package com.example.demo.economy;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class EconomyRepository {
    private final JdbcClient jdbc;

    EconomyRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    Optional<UUID> lockAccount(String username) {
        return jdbc.sql("SELECT id FROM accounts WHERE username_key = lower(:username COLLATE \"C\") FOR UPDATE")
                .param("username", username).query(UUID.class).optional();
    }

    Optional<Wallet> wallet(String username) {
        return jdbc.sql("""
                SELECT a.jetons, a.wallet_version, a.equipped_outfit, a.equipped_vehicle,
                    ARRAY(SELECT item FROM cosmetic_purchases WHERE account_id = a.id ORDER BY item) AS owned
                FROM accounts a WHERE a.username_key = lower(:username COLLATE "C")
                """).param("username", username).query((row, index) -> new Wallet(
                        row.getLong("jetons"), row.getLong("wallet_version"),
                        row.getString("equipped_outfit"), row.getString("equipped_vehicle"),
                        List.of((String[]) row.getArray("owned").getArray()))).optional();
    }

    void reward(UUID account, int year, boolean finale, boolean replayAllowed) {
        jdbc.sql("""
                UPDATE accounts a
                SET jetons = a.jetons + 100 * (
                        SELECT count(*) FROM epochs WHERE year > a.rewarded_year AND year <= :year
                    ) + CASE WHEN :finale AND NOT a.finale_rewarded THEN 100 ELSE 0 END
                      + CASE WHEN :replay AND :year <= a.rewarded_year AND (NOT :finale OR a.finale_rewarded)
                             THEN 20 ELSE 0 END,
                    rewarded_year = greatest(a.rewarded_year, :year),
                    finale_rewarded = a.finale_rewarded OR :finale,
                    wallet_version = a.wallet_version + 1
                WHERE id = :account AND (rewarded_year < :year OR (:finale AND NOT finale_rewarded) OR :replay)
                """).param("year", year).param("finale", finale).param("replay", replayAllowed)
                .param("account", account).update();
    }

    void purchase(UUID account, String item) {
        jdbc.sql("INSERT INTO cosmetic_purchases (account_id, item) VALUES (:account, :item)")
                .param("account", account).param("item", item).update();
    }

    void equip(UUID account, String item, boolean vehicle, int price) {
        jdbc.sql("""
                UPDATE accounts
                SET equipped_outfit = CASE WHEN :vehicle THEN equipped_outfit ELSE :item END,
                    equipped_vehicle = CASE WHEN :vehicle THEN :item ELSE equipped_vehicle END,
                    jetons = jetons - :price,
                    wallet_version = wallet_version + 1
                WHERE id = :account
                """).param("account", account).param("item", item)
                .param("vehicle", vehicle).param("price", price).update();
    }

    Optional<Draw> draw(UUID account, UUID id) {
        return jdbc.sql("SELECT symbols, winnings FROM echo_draws WHERE account_id = :account AND id = :id")
                .param("account", account).param("id", id).query(Draw.class).optional();
    }

    void recordDraw(UUID account, UUID id, Draw draw, int stake) {
        jdbc.sql("INSERT INTO echo_draws (account_id, id, symbols, winnings) VALUES (:account, :id, :symbols, :winnings)")
                .param("account", account).param("id", id)
                .param("symbols", draw.symbols()).param("winnings", draw.winnings()).update();
        jdbc.sql("UPDATE accounts SET jetons = jetons + :delta, wallet_version = wallet_version + 1 WHERE id = :account")
                .param("account", account).param("delta", draw.winnings() - stake).update();
    }

    record Draw(String symbols, int winnings) {
    }
}
