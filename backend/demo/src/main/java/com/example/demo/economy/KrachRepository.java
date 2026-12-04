package com.example.demo.economy;

import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import tools.jackson.databind.json.JsonMapper;

@Repository
class KrachRepository {
    private final JdbcClient jdbc;
    private final JsonMapper json;

    KrachRepository(JdbcClient jdbc, JsonMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    Optional<KrachService.Result> result(UUID account, UUID id) {
        return jdbc.sql("SELECT result::text FROM krach_actions WHERE account_id = :account AND id = :id")
                .param("account", account).param("id", id).query(String.class).optional()
                .map(value -> json.readValue(value, KrachService.Result.class));
    }

    void record(UUID account, UUID id, KrachService.Result result) {
        jdbc.sql("INSERT INTO krach_actions VALUES (:account, :id, CAST(:result AS jsonb))")
                .param("account", account).param("id", id).param("result", json.writeValueAsString(result)).update();
    }

    Optional<KrachService.Hand> hand(UUID account) {
        return jdbc.sql("SELECT hand::text FROM krach_blackjack WHERE account_id = :account")
                .param("account", account).query(String.class).optional()
                .map(value -> json.readValue(value, KrachService.Hand.class));
    }

    void saveHand(UUID account, KrachService.Hand hand) {
        jdbc.sql("""
                INSERT INTO krach_blackjack VALUES (:account, CAST(:hand AS jsonb))
                ON CONFLICT (account_id) DO UPDATE SET hand = excluded.hand
                """).param("account", account).param("hand", json.writeValueAsString(hand)).update();
    }

    void adjust(UUID account, int delta) {
        if (delta == 0) return;
        jdbc.sql("""
                UPDATE accounts SET jetons = jetons + :delta, wallet_version = wallet_version + 1
                WHERE id = :account
                """).param("account", account).param("delta", delta).update();
    }
}
