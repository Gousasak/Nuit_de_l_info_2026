CREATE TABLE player_avatars (
    account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    name varchar(60) NOT NULL CHECK (btrim(name) <> ''),
    gender varchar(10) NOT NULL CHECK (gender IN ('neutre', 'feminin', 'masculin')),
    skin_color varchar(7) NOT NULL CHECK (skin_color ~ '^#[0-9A-Fa-f]{6}$'),
    hair_color varchar(7) NOT NULL CHECK (hair_color ~ '^#[0-9A-Fa-f]{6}$'),
    hair_style varchar(10) NOT NULL CHECK (hair_style IN ('court', 'long', 'boucle', 'rase')),
    outfit_color varchar(7) NOT NULL CHECK (outfit_color ~ '^#[0-9A-Fa-f]{6}$'),
    accessory varchar(10) NOT NULL CHECK (accessory IN ('aucun', 'lunettes', 'casquette'))
);
