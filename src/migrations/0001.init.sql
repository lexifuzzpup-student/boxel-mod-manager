CREATE TABLE users (
    user_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) NOT NULL,

    UNIQUE(username)
);

CREATE TABLE logins (
    login_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INT REFERENCES users(user_id) NOT NULL,
    email VARCHAR(100),
    password VARCHAR(256),

    UNIQUE(email)
);

CREATE TABLE sessions (
    session_token VARCHAR(256) PRIMARY KEY,
    user_id INT REFERENCES users(user_id) NOT NULL,
    expiration_timestamp TIMESTAMP NOT NULL
);

CREATE TABLE mods (
    mod_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(4000),
    author_id INT REFERENCES users(user_id) NOT NULL
);

CREATE TABLE mod_versions (
    mod_version_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mod_id INT REFERENCES mods(mod_id) NOT NULL,
    version VARCHAR(20) NOT NULL,
    file_url VARCHAR(2048) NOT NULL,
    upload_timestamp TIMESTAMP NOT NULL,
    last_modified_timestamp TIMESTAMP NOT NULL
);

CREATE TABLE tags (
    tag_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL
);

CREATE TABLE mods_tags (
    mod_id INT REFERENCES mods(mod_id),
    tag_id INT REFERENCES tags(tag_id),

    PRIMARY KEY (mod_id, tag_id)
);

CREATE TABLE mod_upvotes (
    mod_id INT REFERENCES mods(mod_id),
    user_id INT REFERENCES users(user_id),
    upvote_timestamp TIMESTAMP NOT NULL,

    PRIMARY KEY (mod_id, user_id)
);

CREATE TABLE mod_version_downloads (
    mod_version_download_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mod_version_id INT REFERENCES mod_versions(mod_version_id) NOT NULL,
    user_id INT REFERENCES users(user_id) NOT NULL,
    download_timestamp TIMESTAMP NOT NULL
);