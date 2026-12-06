import { password, SHA512 } from "bun";
import Elysia from "elysia";
import z from "zod";
import { sql } from "./database";
import { ApiError } from "./errors";
import { DatabaseSchema, ModFilter, type ApiSchema } from "./schema";
import { garage } from "./garage";
import { SnowflakeId } from "@akashrajpurohit/snowflake-id";

async function createSession(userId: number, minutesUntilExpiration: number) {
    const expiration = new Date();
    expiration.setMinutes(expiration.getMinutes() + minutesUntilExpiration);

    const tokenBytes = new Uint8Array(512);
    crypto.getRandomValues(tokenBytes);
    const token = tokenBytes.toBase64();

    await sql<[ DatabaseSchema.Session ]>`
        INSERT INTO sessions ( session_token, user_id, expiration_timestamp )
        VALUES ( ${SHA512.hash(token, "base64")}, ${userId}, ${expiration} )
        RETURNING *`;

    return { token, expiration } as ApiSchema.UnencryptedSession;
}

const snowflake = SnowflakeId({ epoch: 1796586502071 });

export default new Elysia({ name: "api" })
    .onError(({ code, error }) => {
        if(code == "VALIDATION") {
            return Response.json({ type: ApiError.VALIDATION, error: error.messageValue }, { status: 422 })
        }
    })
    .macro("tryAuthenticate", {
        async resolve({ headers }): Promise<{ session: DatabaseSchema.Session | null, user: DatabaseSchema.User | null }> {
            const token = headers.authorization;

            if(!token) return { session: null, user: null };

            const [ session ] = await sql<DatabaseSchema.Session[]>`
                SELECT *
                FROM sessions
                WHERE session_token = ${SHA512.hash(token, "base64")}`;

            if(!session) {
                return { session: null, user: null };
            }

            if(session.expiration_timestamp.getTime() < Date.now()) {
                await sql`DELETE FROM sessions WHERE session_token = ${session.token}`;
                return { session: null, user: null };
            }

            const [ userRecord ] = await sql<[ DatabaseSchema.User ]>`
                SELECT *
                FROM users
                WHERE user_id = ${session.user_id}`;

            return { session, user: userRecord };
        }
    })
    .macro("authenticate", {
        tryAuthenticate: true,
        async resolve({ session, user, status }) {
            if(!session || !user) {
                return status(401, { type: ApiError.INVALID_SESSION });
            }

            return { session, user };
        }
    })
    .post("/register", async ({ body }) => {
        if(body.email == "") body.email = null;

        const [ existingUser ] = await sql<DatabaseSchema.User[]>`
            SELECT * FROM users
            WHERE username = ${body.username}`;

        if(existingUser) return Response.json({ type: ApiError.USERNAME_TAKEN }, { status: 409 });
        
        if(body.email != null) {
            const [ existingLogin ] = await sql<DatabaseSchema.Login[]>`
                SELECT * FROM logins
                WHERE email = ${body.email}`;

            if(existingLogin) return Response.json({ type: ApiError.EMAIL_TAKEN }, { status: 409 });
        }

        const [ userRecord ] = await sql<[DatabaseSchema.User]>`
            INSERT INTO users ( username )
            VALUES ( ${body.username} )
            RETURNING *`;
        
        const hashedPassword = await password.hash(body.password);

        await sql`
            INSERT INTO logins ( user_id, email, password )
            VALUES ( ${userRecord.user_id}, ${body.email}, ${hashedPassword} )`;

        const session = await createSession(userRecord.user_id, 60 * 24);
        return Response.json(session);
    }, {
        body: z.object({
            username: z.string().trim().min(4, "Must be at least 4 characters").max(50, "Cannot be over 50 characters"),
            email: z.email("Must be a valid email").or(z.literal("")).nullable(),
            password: z.string().trim().min(4, "Must be at least 4 characters"),
            passwordConfirm: z.string().trim().min(4, "Must be at least 4 characters"),
        })
    })
    .post("/login", async ({ body }) => {
        let [ loginRecord ] = await sql<DatabaseSchema.Login[]>`
            SELECT *
            FROM logins
            WHERE email = ${body.username}`;
        
        if(!loginRecord) {
            [ loginRecord ] = await sql<DatabaseSchema.Login[]>`
                SELECT l.*
                FROM users u
                JOIN logins l ON l.user_id = u.user_id
                WHERE u.username = ${body.username}`;
        }

        if(!loginRecord) {
            return Response.json({ type: ApiError.USER_NOT_FOUND }, { status: 404 });
        }

        if(loginRecord.password == null) {
            return Response.json({ type: ApiError.NO_PASSWORD_SET }, { status: 409 });
        }
        
        const success = await password.verify(body.password, loginRecord.password);
        if(!success) {
            return Response.json({ type: ApiError.INCORRECT_PASSWORD }, { status: 403 });
        }

        const session = await createSession(loginRecord.user_id, 60 * 24);
        return Response.json(session);
    }, {
        body: z.object({
            username: z.string().trim(),
            password: z.string().trim()
        })
    })
    .get("/user/me", async ({ user }) => {
        return Response.json(user);
    }, {
        authenticate: true
    })
    .get("/user/:userId", async ({ params }) => {
        const [ userRecord ] = await sql<[ DatabaseSchema.User ]>`
            SELECT *
            FROM users
            WHERE user_id = ${params.userId}`;
        
        if(userRecord == null) return Response.json({ type: ApiError.USER_NOT_FOUND }, { status: 404 });

        return Response.json(userRecord);
    }, {
        params: z.object({
            userId: z.coerce.number()
        })
    })
    .post("/mod/create", async ({ user, body }) => {
        const [ mod ] = await sql<[ DatabaseSchema.Mod ]>`
            INSERT INTO mods ( name, description, author_id, creation_timestamp )
            VALUES ( ${body.name}, ${body.description}, ${user.user_id}, ${new Date} )
            RETURNING *`;

        return Response.json(mod);
    }, {
        authenticate: true,
        body: z.object({
            name: z.string().trim().min(2, "Must be at least 2 characters").max(100, "Cannot be over 100 characters"),
            description: z.preprocess(v => v ? v : null, z.string().max(4000, "Cannot be over 4000 characters").nullable())
        })
    })
    .route("GET", "/mods", async ({ query }) => {
        const sqlQuery = [
            `SELECT
                mods.mod_id,
                mods.name as mod_name,
                users.user_id as author_id,
                users.username as author_name,
                COUNT(DISTINCT mod_versions.*) as version_count,
                COUNT(DISTINCT mod_upvotes.*) as upvotes,
                COUNT(DISTINCT mod_version_downloads.*) as downloads,
                MAX(mod_versions.upload_timestamp) as last_updated`,
            `FROM mods`,
            `JOIN users ON mods.author_id = users.user_id`,
            `LEFT JOIN mod_versions ON mod_versions.mod_id = mods.mod_id`,
            `LEFT JOIN mod_upvotes ON mod_upvotes.mod_id = mods.mod_id`,
            `LEFT JOIN mod_version_downloads ON mod_version_downloads.mod_id = mods.mod_id`
        ]
        const where = new Array<string>;
        const params = new Array<any>;

        if(query.author != null) {
            where.push(`mods.author_id = $${params.push(query.author)}`);
        }
        if(query.name) {
            where.push(`mods.name LIKE '%' || LOWER($${params.push(query.name)}) || '%'`)
        }
        
        if(where.length > 0) {
            sqlQuery.push("WHERE " + where.map(v => `(${v})`).join(" AND "));
        }

        sqlQuery.push(`GROUP BY mods.mod_id, users.user_id`);

        if(query.order) {
            const direction = query.direction === ModFilter.Direction.ASCENDING ? "ASC" : "DESC";

            switch(query.order) {
                case ModFilter.Order.DOWNLOADS:
                    sqlQuery.push(`ORDER BY downloads ${direction}`);
                    break;
                case ModFilter.Order.CREATED:
                    sqlQuery.push(`ORDER BY mods.creation_timestamp ${direction}`);
                    break;
                case ModFilter.Order.LAST_MODIFIED:
                    sqlQuery.push(`ORDER BY last_updated ${direction}`);
                    break;
                case ModFilter.Order.UPVOTES:
                    sqlQuery.push(`ORDER BY upvotes ${direction}`);
                    break;
                case ModFilter.Order.VERSIONS:
                    sqlQuery.push(`ORDER BY version_count ${direction}`);
                    break;
            }
        }


        const mods = await sql.unsafe<ApiSchema.Mods["mods"]>(sqlQuery.join(" "), params);
        
        // postgres.js is returning these as numbers because they're 64-bit ints
        for(const mod of mods) {
            mod.version_count = +mod.version_count;
            mod.upvotes = +mod.upvotes;
            mod.downloads = +mod.downloads;
        }
        
        return Response.json({
            mods
        } satisfies ApiSchema.Mods);
    }, {
        query: z.object({
            author: z.coerce.number().optional(),
            name: z.string().optional(),
            order: z.enum(ModFilter.Order).optional(),
            direction: z.enum(ModFilter.Direction).optional()
        })
    })
    .group("/mod/:modId", {
        params: z.object({
            modId: z.coerce.number()
        }),
    }, app => app
        .macro("getMod", {
            async resolve({ params, status }) {
                const [ mod ] = await sql<DatabaseSchema.Mod[]>`
                    SELECT * FROM mods
                    WHERE mod_id = ${params.modId}`;

                if(!mod) return status(404, { type: ApiError.MOD_NOT_FOUND });

                return { mod };
            }
        })
        .macro("needsModAuthor", {
            authenticate: true,
            getMod: true,
            async resolve({ user, mod, status }) {
                if(mod.author_id != user.user_id) {
                    return status(403, { type: ApiError.INSUFFICIENT_PERMISSIONS });
                }
            }
        })
        .get("", async ({ mod, user }) => {
            const [ author ] = await sql<DatabaseSchema.User[]>`
                SELECT * FROM users
                WHERE user_id = ${mod.author_id}`;

            const versions = await sql<ApiSchema.ModVersion[]>`
                SELECT v.*, COUNT(DISTINCT d.*) as downloads
                FROM mod_versions v
                LEFT JOIN mod_version_downloads d ON d.mod_id = v.mod_id AND d.version = v.version
                WHERE v.mod_id = ${mod.mod_id}
                GROUP BY v.mod_id, v.version`;
            
            for(const version of versions) version.downloads = +version.downloads;

            const [ upvotes ] = await sql<[{ count: number }]>`
                SELECT COUNT(*) AS count
                FROM mod_upvotes
                WHERE mod_id = ${mod.mod_id}`;
            
            upvotes.count = +upvotes.count;
            
            let upvote;
            if(user) {
                [ upvote ] = await sql<DatabaseSchema.ModUpvote[]>`
                    SELECT * FROM mod_upvotes
                    WHERE user_id = ${user.user_id} AND mod_id = ${mod.mod_id}`;
            }

            const [ downloads ] = await sql<[{ count: number }]>`
                SELECT DISTINCT COUNT(*) as count
                FROM mod_version_downloads
                WHERE mod_id = ${mod.mod_id}`
            
            downloads.count = +downloads.count;

            const [ lastUpdated ] = await sql<[{ date: Date | null }]>`
                SELECT MAX(upload_timestamp) as date
                FROM mod_versions
                WHERE mod_id = ${mod.mod_id}`

            return Response.json({
                mod_id: mod.mod_id,
                description: mod.description,
                name: mod.name,
                author: author ?? null,
                versions,
                upvotes: upvotes.count,
                is_upvoted: upvote != null,
                downloads: downloads.count,
                last_updated: lastUpdated.date
            } satisfies ApiSchema.Mod);
        }, {
            tryAuthenticate: true,
            getMod: true
        })
        .patch("", async ({ body, mod }) => {
            if(body.description === "") body.description = null;
            
            const [ updatedMod ] = await sql<[DatabaseSchema.Mod]>`
                UPDATE mods
                SET name = ${body.name},
                    description = ${body.description}
                WHERE mod_id = ${mod.mod_id}
                RETURNING *`;
            
            return Response.json(updatedMod);
        }, {
            needsModAuthor: true,
            body: z.object({
                name: z.string().trim().min(2, "Must be at least 2 characters").max(100, "Cannot be over 100 characters"),
                description: z.string().max(4000, "Cannot be over 4000 characters").nullable()
            })
        })
        .post("/upvote", async ({ body, user, mod }) => {
            if(body.vote) {
                await sql`
                    INSERT INTO mod_upvotes (mod_id, user_id, upvote_timestamp)
                    VALUES (${mod.mod_id}, ${user.user_id}, ${new Date})`;
            } else {
                await sql`
                    DELETE FROM mod_upvotes
                    WHERE mod_id = ${mod.mod_id} AND user_id = ${user.user_id}`;
            }

            const [ upvotes ] = await sql<[{ count: number }]>`
                SELECT COUNT(*) AS count
                FROM mod_upvotes
                WHERE mod_id = ${mod.mod_id}`;

            upvotes.count = +upvotes.count;
            
            return Response.json(upvotes satisfies ApiSchema.Upvote);
        }, {
            getMod: true,
            authenticate: true,
            body: z.object({
                vote: z.boolean()
            })
        })
        .group("/version/:version", {
            params: z.object({
                version: z.string()
            })
        }, app => app
            .macro("getVersion", {
                async resolve({ params, status }) {
                    const [ modVersion ] = await sql<[ DatabaseSchema.ModVersion ]>`
                        SELECT * FROM mod_versions
                        WHERE mod_id = ${params.modId} AND version = ${params.version}`;
                    
                    if(modVersion == null) return status(404, { type: ApiError.VERSION_NOT_FOUND });

                    return { modVersion };
                }
            })
            .get("", async ({ modVersion }) => {
                return Response.json(modVersion);
            }, {
                getVersion: true
            })
            .get("/download", async ({ mod, modVersion, user, set }) => {
                await sql`
                    INSERT INTO mod_version_downloads (mod_id, version, user_id, download_timestamp)
                    VALUES (${modVersion.mod_id}, ${modVersion.version}, ${user?.user_id ?? null}, ${new Date})`

                const file = garage.file(modVersion.file_url);

                const [ author ] = await sql<{ username: string }[]>`
                    SELECT username
                    FROM users
                    WHERE user_id = ${mod.author_id}`;

                const filename = `${mod.name} ${modVersion.version}${author ? " - " + author.username : ""}.zip`;
                set.headers["content-disposition"] = `attachment; filename=${JSON.stringify(filename)}`

                return file.stream();
            }, {
                getMod: true,
                getVersion: true,
                tryAuthenticate: true
            })
            .put("/file", async ({ body, modVersion }) => {
                const filename = `mods/${snowflake.generate()}.zip`;
                const file = garage.file(filename);
                await file.write(body.file);

                await sql<[DatabaseSchema.ModVersion]>`
                    UPDATE mod_versions
                    SET file_url = ${filename}
                    WHERE mod_id = ${modVersion.mod_id} AND version = ${modVersion.version}`;
                
                return { success: true };
            }, {
                getVersion: true,
                needsModAuthor: true,
                body: z.object({
                    file: z.file()
                })
            })
            .post("/rename", async ({ body, modVersion }) => {
                const [ existingVersion ] = await sql<[ DatabaseSchema.ModVersion ]>`
                    SELECT * FROM mod_versions
                    WHERE mod_id = ${modVersion.mod_id} AND version = ${body.version}`;
                
                if(existingVersion) return Response.json({ type: ApiError.VERSION_ALREADY_EXISTS }, { status: 409 });

                const [ newVersion ] = await sql<[DatabaseSchema.ModVersion]>`
                    INSERT INTO mod_versions (
                        mod_id,
                        version,
                        file_url,
                        upload_timestamp,
                        last_modified_timestamp
                    ) VALUES (
                        ${modVersion.mod_id},
                        ${body.version},
                        ${modVersion.file_url},
                        ${modVersion.upload_timestamp},
                        ${new Date}
                    )
                    RETURNING *`;

                await sql`
                    UPDATE mod_version_downloads
                    SET version = ${newVersion.version}
                    WHERE mod_id = ${modVersion.mod_id} AND version = ${modVersion.version}`;

                await sql`
                    DELETE FROM mod_versions
                    WHERE mod_id = ${modVersion.mod_id} AND version = ${modVersion.version}`;

                return Response.json({ success: true });
            }, {
                getVersion: true,
                needsModAuthor: true,
                body: z.object({
                    version: z.string().trim().nonempty()
                })
            })
            .post("", async ({ params, body }) => {
                const [ existingVersion ] = await sql<[ DatabaseSchema.ModVersion ]>`
                    SELECT * FROM mod_versions
                    WHERE mod_id = ${params.modId} AND version = ${params.version}`;
                
                if(existingVersion) return Response.json({ type: ApiError.VERSION_ALREADY_EXISTS }, { status: 409 })

                const filename = `mods/${snowflake.generate()}.zip`;
                const file = garage.file(filename);
                await file.write(body.file);
                
                const [ modVersion ] = await sql<[ DatabaseSchema.ModVersion ]>`
                    INSERT INTO mod_versions (
                        mod_id,
                        version,
                        file_url,
                        upload_timestamp,
                        last_modified_timestamp
                    ) VALUES (
                        ${params.modId},
                        ${params.version},
                        ${filename},
                        ${new Date},
                        ${new Date}
                    )
                    RETURNING *`;

                return Response.json(modVersion);
            }, {
                needsModAuthor: true,
                body: z.object({
                    file: z.file()
                })
            })
            .delete("", async ({ modVersion }) => {
                await sql`
                    DELETE FROM mod_version_downloads
                    WHERE mod_id = ${modVersion.mod_id} AND version = ${modVersion.version}`;

                await sql`
                    DELETE FROM mod_versions
                    WHERE mod_id = ${modVersion.mod_id} AND version = ${modVersion.version}`;

                return Response.json({ success: true });
            }, {
                getVersion: true,
                needsModAuthor: true
            })
        )
    )