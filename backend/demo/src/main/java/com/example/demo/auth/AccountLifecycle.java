package com.example.demo.auth;

import com.example.demo.characters.Avatar;
import com.example.demo.characters.AvatarService;
import com.example.demo.progress.ProgressService;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.json.JsonMapper;

@Service
public class AccountLifecycle {
    private final JdbcClient jdbc;
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final AvatarService avatars;
    private final JsonMapper json;
    private final ProgressService progress;

    AccountLifecycle(JdbcClient jdbc, AccountRepository accounts, PasswordEncoder passwords,
                     AvatarService avatars, JsonMapper json, ProgressService progress) {
        this.jdbc = jdbc;
        this.accounts = accounts;
        this.passwords = passwords;
        this.avatars = avatars;
        this.json = json;
        this.progress = progress;
    }

    RequestView request(String username, String password, Avatar avatar) {
        var key = AccountService.key(username);
        var id = UUID.randomUUID();
        if (accounts.findByUsernameKey(key).isPresent() || jdbc.sql("""
                INSERT INTO account_requests (id, username, username_key, password_hash, avatar)
                VALUES (:id, :username, :key, :hash, CAST(:avatar AS jsonb))
                ON CONFLICT (username_key) DO NOTHING
                """).param("id", id).param("username", username).param("key", key)
                .param("hash", passwords.encode(password))
                .param("avatar", avatar == null ? null : json.writeValueAsString(avatar), java.sql.Types.VARCHAR)
                .update() == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce pseudo est déjà utilisé.");
        }
        return track(id);
    }

    Optional<RequestView> recover(String username, String password) {
        return jdbc.sql("""
                SELECT id, password_hash FROM account_requests
                WHERE username_key = :key AND password_hash IS NOT NULL
                """).param("key", AccountService.key(username))
                .query((row, index) -> new Tracking(row.getObject("id", UUID.class), row.getString("password_hash")))
                .optional().filter(request -> passwords.matches(password, request.hash()))
                .map(request -> track(request.id()));
    }

    Optional<ClosedAccount> recoverArchive(String username, String password) {
        return jdbc.sql("""
                SELECT username, password_hash, close_at FROM accounts
                WHERE username_key = :key AND retention_days = 30 AND close_at <= now()
                    AND close_at + interval '720 hours' > now()
                """).param("key", AccountService.key(username))
                .query(ArchivedCredentials.class).optional()
                .filter(account -> passwords.matches(password, account.passwordHash()))
                .map(account -> new ClosedAccount(account.username(), account.closeAt(),
                        account.closeAt().plusDays(30), progress.findYear(account.username()),
                        avatars.find(account.username()).orElse(null)));
    }

    RequestView track(UUID id) {
        return jdbc.sql("""
                SELECT id, username, status, updated_at FROM account_requests WHERE id = :id
                """).param("id", id).query(RequestView.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    List<RequestView> requests() {
        return jdbc.sql("""
                SELECT id, username, status, updated_at FROM account_requests
                ORDER BY CASE WHEN status IN ('APPROVED', 'REJECTED') THEN 1 ELSE 0 END, updated_at DESC
                """).query(RequestView.class).list();
    }

    @Transactional
    public RequestView decide(UUID id, Status status) {
        var request = jdbc.sql("""
                SELECT username, username_key, password_hash, avatar::text AS avatar, status
                FROM account_requests WHERE id = :id FOR UPDATE
                """).param("id", id).query(PendingRequest.class).optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (request.status() == status) return track(id);
        if (request.status().terminal()
                || (request.status() == Status.PAUSED && status != Status.REVIEW)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        if (status == Status.APPROVED) {
            if (!accounts.insert(request.username(), request.usernameKey(), request.passwordHash())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            }
            jdbc.sql("UPDATE accounts SET welcome_pending = true WHERE username_key = :key")
                    .param("key", request.usernameKey()).update();
            if (request.avatar() != null) {
                avatars.save(request.username(), json.readValue(request.avatar(), Avatar.class)).orElseThrow();
            }
        }
        jdbc.sql("""
                UPDATE account_requests SET status = :status, updated_at = now(),
                    password_hash = CASE WHEN :status = 'APPROVED' THEN NULL ELSE password_hash END,
                    avatar = CASE WHEN :status IN ('APPROVED', 'REJECTED') THEN NULL ELSE avatar END,
                    account_id = (SELECT id FROM accounts WHERE username_key = :key AND :status = 'APPROVED')
                WHERE id = :id
                """).param("status", status.name()).param("key", request.usernameKey())
                .param("id", id).update();
        return track(id);
    }

    AccountTimeline timeline(String username) {
        return jdbc.sql("""
                SELECT welcome_pending, close_at, retention_days, reminded_at
                FROM accounts WHERE username = :username
                """).param("username", username).query(AccountTimeline.class).single();
    }

    void acknowledgeWelcome(String username) {
        jdbc.sql("UPDATE accounts SET welcome_pending = false WHERE username = :username")
                .param("username", username).update();
    }

    AccountTimeline schedule(String username, OffsetDateTime closeAt, Retention retention) {
        var now = OffsetDateTime.now(ZoneOffset.UTC);
        if (closeAt.isBefore(now.plusHours(24)) || closeAt.isAfter(now.plusYears(1))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (jdbc.sql("""
                UPDATE accounts SET close_at = :closeAt, retention_days = :days, reminded_at = NULL
                WHERE username = :username AND NOT administrator AND closed_at IS NULL
                    AND (close_at IS NULL OR close_at > now())
                """).param("closeAt", closeAt).param("days", retention.days)
                .param("username", username).update() == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        return timeline(username);
    }

    AccountTimeline cancel(String username) {
        jdbc.sql("""
                UPDATE accounts SET close_at = NULL, retention_days = NULL, reminded_at = NULL
                WHERE username = :username AND closed_at IS NULL AND close_at > now()
                """).param("username", username).update();
        var timeline = timeline(username);
        if (timeline.closeAt() != null) throw new ResponseStatusException(HttpStatus.CONFLICT);
        return timeline;
    }

    @Scheduled(fixedDelayString = "${museum.lifecycle.delay-ms:60000}")
    @Transactional
    public void processDeadlines() {
        jdbc.sql("""
                UPDATE accounts SET reminded_at = now() WHERE close_at > now()
                    AND close_at <= now() + interval '24 hours' AND reminded_at IS NULL
                """).update();
        jdbc.sql("""
                UPDATE accounts SET closed_at = close_at, welcome_pending = false
                WHERE close_at <= now() AND closed_at IS NULL
                RETURNING username
                """).query(String.class).list().forEach(accounts::revokeSessions);
        jdbc.sql("""
                DELETE FROM account_requests USING accounts
                WHERE account_requests.account_id = accounts.id AND accounts.closed_at IS NOT NULL
                """).update();
        jdbc.sql("""
                DELETE FROM accounts WHERE closed_at + retention_days * interval '24 hours' <= now()
                """).update();
        jdbc.sql("""
                DELETE FROM account_requests WHERE status <> 'APPROVED'
                    AND updated_at < now() - CASE WHEN status = 'REJECTED'
                        THEN interval '30 days' ELSE interval '90 days' END
                """).update();
    }

    enum Status {
        SENT, REVIEW, PAUSED, APPROVED, REJECTED;

        boolean terminal() {
            return this == APPROVED || this == REJECTED;
        }
    }

    enum Retention {
        STANDARD(0), LONG(30);

        final int days;

        Retention(int days) {
            this.days = days;
        }
    }

    record RequestView(UUID id, String username, Status status, OffsetDateTime updatedAt) {}
    record AccountTimeline(boolean welcomePending, OffsetDateTime closeAt, Integer retentionDays, OffsetDateTime remindedAt) {}
    record ClosedAccount(String username, OffsetDateTime closedAt, OffsetDateTime purgeAt, int year, Avatar avatar) {}
    record ArchivedCredentials(String username, String passwordHash, OffsetDateTime closeAt) {}
    private record Tracking(UUID id, String hash) {}
    record PendingRequest(String username, String usernameKey, String passwordHash, String avatar, Status status) {}
}
