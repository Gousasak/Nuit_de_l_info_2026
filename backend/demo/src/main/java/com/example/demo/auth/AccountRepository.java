package com.example.demo.auth;

import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class AccountRepository {
    private final JdbcClient jdbc;

    AccountRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    Optional<AccountCredentials> findByUsernameKey(String key) {
        return jdbc.sql("SELECT username, password_hash, administrator FROM accounts WHERE username_key = :key")
                .param("key", key)
                .query(AccountCredentials.class)
                .optional();
    }

    boolean active(String username) {
        return jdbc.sql("""
                SELECT EXISTS (SELECT 1 FROM accounts WHERE username = :username
                    AND closed_at IS NULL AND (close_at IS NULL OR close_at > now()))
                """).param("username", username).query(Boolean.class).single();
    }

    boolean insert(String username, String key, String passwordHash) {
        return jdbc.sql("""
                INSERT INTO accounts (id, username, username_key, password_hash)
                VALUES (:id, :username, :key, :passwordHash)
                ON CONFLICT (username_key) DO NOTHING
                """)
                .param("id", UUID.randomUUID())
                .param("username", username)
                .param("key", key)
                .param("passwordHash", passwordHash)
                .update() == 1;
    }

    boolean updatePassword(String key, String previousHash, String newHash) {
        return jdbc.sql("""
                UPDATE accounts SET password_hash = :newHash
                WHERE username_key = :key AND password_hash = :previousHash
                """).param("key", key).param("previousHash", previousHash).param("newHash", newHash)
                .update() == 1;
    }

    void revokeSessions(String username) {
        jdbc.sql("DELETE FROM spring_session WHERE principal_name = :username")
                .param("username", username).update();
    }

    record AccountCredentials(String username, String passwordHash, boolean administrator) {
    }
}
