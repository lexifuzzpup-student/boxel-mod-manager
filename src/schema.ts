import z from "zod";

export namespace DatabaseSchema {
    export type Login = z.infer<typeof Login>;
    export const Login = z.object({
        login_id: z.int(),
        user_id: z.int(),
        email: z.string().nullable(),
        password: z.string().nullable()
    });

    export type User = z.infer<typeof User>;
    export const User = z.object({
        user_id: z.int(),
        username: z.string(),
    });

    export type Session = z.infer<typeof Session>;
    export const Session = z.object({
        token: z.string(),
        user_id: z.int(),
        expiration_timestamp: z.date()
    });

    export type Mod = z.infer<typeof Mod>;
    export const Mod = z.object({
        mod_id: z.int(),
        name: z.string(),
        description: z.string().nullable(),
        author_id: z.int()
    });

    export type ModVersion = z.infer<typeof ModVersion>;
    export const ModVersion = z.object({
        mod_id: z.int(),
        version: z.string(),
        file_url: z.string(),
        upload_timestamp: z.date(),
        last_modified_timestamp: z.date()
    });

    export type Tag = z.infer<typeof Tag>;
    export const Tag = z.object({
        tag_id: z.int(),
        name: z.string()
    });

    export type ModTag = z.infer<typeof ModTag>;
    export const ModTag = z.object({
        mod_id: z.int(),
        tag_id: z.int()
    });

    export type ModUpvote = z.infer<typeof ModUpvote>;
    export const ModUpvote = z.object({
        mod_id: z.int(),
        user_id: z.int(),
        upvote_timestamp: z.date()
    });

    export type ModVersionDownload = z.infer<typeof ModVersionDownload>;
    export const ModVersionDownload = z.object({
        mod_version_download_id: z.int(),
        mod_id: z.int(),
        version: z.string(),
        user_id: z.int(),
        download_timestamp: z.date()
    });
}

export namespace ApiSchema {
    export type UnencryptedSession = z.infer<typeof UnencryptedSession>;
    export const UnencryptedSession = z.object({
        token: z.string(),
        expiration: z.coerce.date()
    });

    export type ModVersionDetails = z.infer<typeof ModVersion>;
    export const ModVersionDetails = z.object({
        mod_id: z.int(),
        version: z.string(),
        file_url: z.string(),
        upload_timestamp: z.coerce.date(),
        last_modified_timestamp: z.coerce.date()
    });

    export type ModVersion = z.infer<typeof ModVersion>;
    export const ModVersion = z.object({
        mod_id: z.int(),
        version: z.string(),
        upload_timestamp: z.coerce.date(),
        last_modified_timestamp: z.coerce.date(),
        downloads: z.int()
    });

    export type Mod = z.infer<typeof Mod>;
    export const Mod = z.object({
        mod_id: z.int(),
        name: z.string(),
        description: z.string().nullable(),
        author: DatabaseSchema.User.nullable(),
        versions: ModVersion.array(),
        is_upvoted: z.boolean(),
        upvotes: z.int(),
        downloads: z.int(),
        last_updated: z.coerce.date().nullable()
    });

    export type Mods = z.infer<typeof Mods>;
    export const Mods = z.object({
        mods: z.object({
            mod_id: z.int(),
            mod_name: z.string(),
            author_id: z.int(),
            author_name: z.string(),
            version_count: z.int(),
            upvotes: z.int(),
            downloads: z.int(),
            last_updated: z.coerce.date().nullable()
        }).array()
    })

    export type User = z.infer<typeof User>;
    export const User = z.object({
        user_id: z.int(),
        username: z.string()
    })

    export type Upvote = z.infer<typeof Upvote>;
    export const Upvote = z.object({
        count: z.number()
    })
}

export namespace ModFilter {
    export enum Order {
        DOWNLOADS = "downloads",
        UPVOTES = "score",
        VERSIONS = "versions",
        LAST_MODIFIED = "recently-updated",
        CREATED = "new",
    }
    export enum Direction {
        ASCENDING = "asc",
        DESCENDING = "desc"
    }
}