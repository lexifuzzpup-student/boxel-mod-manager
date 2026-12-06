CREATE TABLE users (
    user_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- enforce unique usernames
    username VARCHAR(50) NOT NULL UNIQUE
);

-- store credentials separately from front-facing user data, so its harder to accidentally leak
CREATE TABLE logins (
    login_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INT REFERENCES users(user_id) NOT NULL,
    email VARCHAR(100) UNIQUE,
    password VARCHAR(256)
);

-- sessions for users, so browsers can be identified with users
CREATE TABLE sessions (
    session_token VARCHAR(256) PRIMARY KEY,
    user_id INT REFERENCES users(user_id) NOT NULL,

    -- expire sessions so leaked/forgotten ones can't be used by others in the future
    expiration_timestamp TIMESTAMP NOT NULL
);

CREATE TABLE mods (
    mod_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(4000),
    author_id INT REFERENCES users(user_id) NOT NULL,
    creation_timestamp TIMESTAMP NOT NULL
);

-- each mod can have multiple versions
CREATE TABLE mod_versions (
    mod_id INT REFERENCES mods(mod_id),
    version VARCHAR(20),

    -- location of the file in Garage
    file_url VARCHAR(2048) NOT NULL,

    -- timestamp analytics
    upload_timestamp TIMESTAMP NOT NULL,
    last_modified_timestamp TIMESTAMP NOT NULL,

    -- multiple-column primary key instead of using a generated one
    PRIMARY KEY (mod_id, version)
);

-- created when a user upvotes a mod, and deleted when a user removes their upvote
CREATE TABLE mod_upvotes (
    mod_id INT REFERENCES mods(mod_id),
    user_id INT REFERENCES users(user_id),
    upvote_timestamp TIMESTAMP NOT NULL,

    -- multiple-column primary key instead of using a generated one
    PRIMARY KEY (mod_id, user_id)
);

-- created when a user downloads a mod
CREATE TABLE mod_version_downloads (
    mod_version_download_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mod_id INT,
    version VARCHAR(20),

    -- nullable, since users who are not logged in can still download mods
    user_id INT REFERENCES users(user_id),
    download_timestamp TIMESTAMP NOT NULL,

    -- multiple columns for a foreign key which reference a mod version (because it has a composite primary key)
    FOREIGN KEY ( mod_id, version ) REFERENCES mod_versions ( mod_id, version )
);