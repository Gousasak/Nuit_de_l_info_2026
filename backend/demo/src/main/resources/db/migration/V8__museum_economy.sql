ALTER TABLE accounts
    ADD COLUMN jetons bigint NOT NULL DEFAULT 0 CHECK (jetons >= 0),
    ADD COLUMN wallet_version bigint NOT NULL DEFAULT 0,
    ADD COLUMN rewarded_year integer NOT NULL DEFAULT 2006 REFERENCES epochs(year),
    ADD COLUMN finale_rewarded boolean NOT NULL DEFAULT false,
    ADD COLUMN equipped_outfit varchar(40) NOT NULL DEFAULT 'tenue-classique',
    ADD COLUMN equipped_vehicle varchar(40) NOT NULL DEFAULT 'tracteur-classique';

UPDATE accounts a
SET rewarded_year = p.year,
    jetons = 100 * (SELECT count(*) FROM epochs WHERE year > 2006 AND year <= p.year)
FROM visit_progress p
WHERE p.account_id = a.id;

CREATE TABLE cosmetic_purchases (
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    item varchar(40) NOT NULL,
    PRIMARY KEY (account_id, item)
);

CREATE TABLE echo_draws (
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    id uuid NOT NULL,
    symbols varchar(3) NOT NULL,
    winnings integer NOT NULL,
    PRIMARY KEY (account_id, id)
);
