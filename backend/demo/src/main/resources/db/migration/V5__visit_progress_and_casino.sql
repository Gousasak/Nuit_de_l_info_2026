INSERT INTO epochs (year, title, description, fictional)
VALUES (2024, 'Le Casino des échos', 'Une salle fictive où tu peux tenter ta chance avec des jetons virtuels.', TRUE);

CREATE TABLE visit_progress (
    account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    year integer NOT NULL REFERENCES epochs(year)
);
