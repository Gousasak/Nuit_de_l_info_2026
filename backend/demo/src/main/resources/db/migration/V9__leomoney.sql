CREATE TABLE level_completions (
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    id uuid NOT NULL,
    PRIMARY KEY (account_id, id)
);

CREATE TABLE krach_actions (
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    id uuid NOT NULL,
    result jsonb NOT NULL,
    PRIMARY KEY (account_id, id)
);

CREATE TABLE krach_blackjack (
    account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    hand jsonb NOT NULL
);
