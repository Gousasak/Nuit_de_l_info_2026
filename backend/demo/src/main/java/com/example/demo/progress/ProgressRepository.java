package com.example.demo.progress;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class ProgressRepository {
    private final JdbcClient jdbc;

    ProgressRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    int findYear(String username) {
        return jdbc.sql("""
                SELECT p.year FROM visit_progress p JOIN accounts a ON a.id = p.account_id
                WHERE a.username_key = lower(:username COLLATE "C")
                """).param("username", username).query(Integer.class).optional().orElse(2006);
    }

    int saveYear(String username, int year) {
        return jdbc.sql("""
                INSERT INTO visit_progress (account_id, year)
                SELECT a.id, e.year FROM accounts a CROSS JOIN epochs e
                WHERE a.username_key = lower(:username COLLATE "C") AND e.year = :year
                ON CONFLICT (account_id) DO UPDATE SET year = greatest(visit_progress.year, excluded.year)
                RETURNING year
                """).param("username", username).param("year", year)
                .query(Integer.class).optional().orElse(0);
    }
}
