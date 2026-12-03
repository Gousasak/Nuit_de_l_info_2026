CREATE TABLE accounts (
    id uuid PRIMARY KEY,
    username varchar(24) NOT NULL CHECK (username COLLATE "C" ~ '^[A-Za-z0-9_-]{3,24}$'),
    username_key varchar(24) NOT NULL UNIQUE CHECK (username_key = lower(username COLLATE "C")),
    password_hash varchar(255) NOT NULL
);

CREATE TABLE spring_session (
    primary_id char(36) PRIMARY KEY,
    session_id char(36) NOT NULL UNIQUE,
    creation_time bigint NOT NULL,
    last_access_time bigint NOT NULL,
    max_inactive_interval integer NOT NULL,
    expiry_time bigint NOT NULL,
    principal_name varchar(100)
);

CREATE INDEX spring_session_by_expiry ON spring_session (expiry_time);
CREATE INDEX spring_session_by_principal ON spring_session (principal_name);

CREATE TABLE spring_session_attributes (
    session_primary_id char(36) REFERENCES spring_session (primary_id) ON DELETE CASCADE,
    attribute_name varchar(200),
    attribute_bytes bytea NOT NULL,
    PRIMARY KEY (session_primary_id, attribute_name)
);
