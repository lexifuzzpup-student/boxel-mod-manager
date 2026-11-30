import { password, SHA512 } from "bun";
import Elysia from "elysia";
import z from "zod";
import { sql } from "./database";
import { ApiError } from "./errors";
import { DatabaseSchema, type ApiSchema } from "./schema";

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

export default new Elysia({ name: "api" })
    .onError(({ code, error }) => {
        if(code == "VALIDATION") {
            return Response.json({ type: ApiError.VALIDATION, error: error.messageValue }, { status: 422 })
        }
    })
    .macro("authenticate", {
        async resolve({ headers, status }) {
            const token = headers.authorization;

            if(!token) return status(401, { type: ApiError.UNAUTHORIZED });

            const [ session ] = await sql<DatabaseSchema.Session[]>`
                SELECT *
                FROM sessions
                WHERE session_token = ${SHA512.hash(token, "base64")}`;

            if(!session) {
                return status(401, { type: ApiError.INVALID_SESSION });
            }

            if(session.expiration_timestamp.getTime() < Date.now()) {
                await sql`DELETE FROM sessions WHERE session_token = ${session.token}`;
                return status(401, { type: ApiError.INVALID_SESSION });
            }

            const [ userRecord ] = await sql<[ DatabaseSchema.User ]>`
                SELECT *
                FROM users
                WHERE user_id = ${session.user_id}`;

            return { user: userRecord };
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
            INSERT INTO mods ( name, description, author_id )
            VALUES ( ${body.name}, ${body.description}, ${user.user_id} )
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
        const where = new Array<string>;
        const params = new Array<any>;

        if(query.author != null) {
            where.push(`m.author_id = $${params.push(query.author)}`);
        }

        let sqlQuery = `
            SELECT
                m.mod_id,
                m.name as mod_name,
                u.user_id as author_id,
                u.username as author_name,
                COUNT(v.version) as version_count
            FROM mods m
            JOIN users u ON m.author_id = u.user_id
            JOIN mod_versions v ON v.mod_id = m.mod_id
            ${where.length > 0 ? "WHERE " + where.map(v => `(${v})`).join(" AND ") : ""}
            GROUP BY m.mod_id, u.user_id
        `
        const mods = await sql.unsafe<ApiSchema.Mods["mods"]>(sqlQuery, params);
        
        // postgres.js is returning this as a number because it's a 64-bit int
        for(const mod of mods) mod.version_count = +mod.version_count;
        
        return Response.json({
            mods
        } satisfies ApiSchema.Mods);
    }, {
        query: z.object({
            author: z.coerce.number().optional()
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
        .get("", async ({ mod }) => {
            const [ author ] = await sql<DatabaseSchema.User[]>`
                SELECT * FROM users
                WHERE user_id = ${mod.author_id}`;

            const versions = await sql<DatabaseSchema.ModVersion[]>`
                SELECT * FROM mod_versions
                WHERE mod_id = ${mod.mod_id}`;

            return Response.json({
                mod_id: mod.mod_id,
                description: mod.description,
                name: mod.name,
                author: author ?? null,
                versions
            } satisfies ApiSchema.Mod);
        }, {
            getMod: true
        })
        .patch("", async ({ body, mod }) => {
            if(body.description === "") body.description = null;
            
            const [ updatedMod ] = await sql<[DatabaseSchema.Mod]>`
                UPDATE mods
                SET name = ${body.name},
                    description = ${body.description}
                RETURNING *`;
            
            return Response.json(updatedMod);
        }, {
            needsModAuthor: true,
            body: z.object({
                name: z.string().trim().min(2, "Must be at least 2 characters").max(100, "Cannot be over 100 characters"),
                description: z.string().max(4000, "Cannot be over 4000 characters").nullable()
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
            .patch("", async ({ body, modVersion }) => {
                const [ updatedVersion ] = await sql<[DatabaseSchema.ModVersion]>`
                    UPDATE mod_versions
                    SET file_url = ${body.file_url}
                    WHERE mod_id = ${modVersion.mod_id} AND version = ${modVersion.version}
                    RETURNING *`;
                
                return updatedVersion satisfies ApiSchema.ModVersion
            }, {
                getVersion: true,
                needsModAuthor: true,
                body: z.object({
                    file_url: z.string().trim().nonempty()
                })
            })
            .post("", async ({ params, body }) => {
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
                        ${body.file_url},
                        ${new Date},
                        ${new Date}
                    )
                    RETURNING *`;

                return Response.json(modVersion);
            }, {
                needsModAuthor: true,
                body: z.object({
                    file_url: z.string().trim().nonempty()
                })
            })
        )
    )