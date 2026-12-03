CREATE TABLE epochs (
    year integer PRIMARY KEY CHECK (year BETWEEN 2006 AND 2046),
    title varchar(120) NOT NULL CHECK (btrim(title) <> ''),
    description text NOT NULL CHECK (btrim(description) <> ''),
    fictional boolean NOT NULL
);

CREATE TABLE player_characters (
    id uuid PRIMARY KEY,
    name varchar(60) NOT NULL CHECK (btrim(name) <> ''),
    color varchar(7) NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
    accessory varchar(40),
    version bigint NOT NULL DEFAULT 0 CHECK (version >= 0)
);
