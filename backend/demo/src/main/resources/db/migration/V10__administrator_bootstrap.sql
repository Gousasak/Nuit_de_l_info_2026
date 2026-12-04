CREATE TABLE administrator_bootstrap (key_hash bytea PRIMARY KEY);

INSERT INTO administrator_bootstrap
SELECT sha256(convert_to(username_key, 'UTF8')) FROM accounts WHERE administrator;
