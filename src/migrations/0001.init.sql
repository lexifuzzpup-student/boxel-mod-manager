CREATE TABLE users (
    user_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE logins (
    login_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INT REFERENCES users(user_id) NOT NULL,
    email VARCHAR(100) UNIQUE,
    password VARCHAR(256)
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
    author_id INT REFERENCES users(user_id) NOT NULL,
    creation_timestamp TIMESTAMP NOT NULL
);

CREATE TABLE mod_versions (
    mod_id INT REFERENCES mods(mod_id),
    version VARCHAR(20),
    file_url VARCHAR(2048) NOT NULL,
    upload_timestamp TIMESTAMP NOT NULL,
    last_modified_timestamp TIMESTAMP NOT NULL,

    PRIMARY KEY (mod_id, version)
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
    mod_id INT,
    version VARCHAR(20),
    user_id INT REFERENCES users(user_id),
    download_timestamp TIMESTAMP NOT NULL,

    FOREIGN KEY ( mod_id, version ) REFERENCES mod_versions ( mod_id, version )
);