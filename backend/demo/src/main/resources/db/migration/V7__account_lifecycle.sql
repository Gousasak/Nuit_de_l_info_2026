ALTER TABLE accounts
    ADD COLUMN administrator boolean NOT NULL DEFAULT false,
    ADD COLUMN welcome_pending boolean NOT NULL DEFAULT false,
    ADD COLUMN close_at timestamptz,
    ADD COLUMN retention_days integer CHECK (retention_days IN (0, 30)),
    ADD COLUMN reminded_at timestamptz,
    ADD COLUMN closed_at timestamptz;

CREATE TABLE account_requests (
    id uuid PRIMARY KEY,
    username varchar(24) NOT NULL,
    username_key varchar(24) NOT NULL UNIQUE,
    password_hash varchar(255),
    avatar jsonb,
    status varchar(12) NOT NULL DEFAULT 'SENT'
        CHECK (status IN ('SENT', 'REVIEW', 'PAUSED', 'APPROVED', 'REJECTED')),
    updated_at timestamptz NOT NULL DEFAULT now(),
    account_id uuid REFERENCES accounts(id) ON DELETE CASCADE
);
