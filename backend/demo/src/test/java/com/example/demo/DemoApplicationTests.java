package com.example.demo;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;
import java.time.OffsetDateTime;
import com.example.demo.auth.AccountLifecycle;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"server.servlet.session.cookie.secure=false",
                "MUSEUM_ADMIN_USERNAME=Test_admin", "MUSEUM_ADMIN_PASSWORD=Admin-portail-test"})
@Testcontainers(disabledWithoutDocker = true)
class DemoApplicationTests {
    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17");

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcClient jdbc;

    @Autowired
    private PasswordEncoder passwords;

    @Autowired
    private AccountLifecycle lifecycle;

    private final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
    private final HttpClient http = HttpClient.newBuilder().cookieHandler(cookies).build();
    private final JsonMapper json = new JsonMapper();

    @Test
    void servesSeededEpochsInOrder() throws Exception {
        var response = send("GET", "/api/v1/epochs", null);
        assertThat(response.statusCode()).isEqualTo(200);
        var epochs = json.readTree(response.body());
        assertThat(epochs.size()).isEqualTo(13);
        assertThat(epochs.get(0).get("year").asInt()).isEqualTo(2006);
        assertThat(epochs.get(4).get("year").asInt()).isEqualTo(2019);
        assertThat(epochs.get(12).get("year").asInt()).isEqualTo(2046);
        assertThat(epochs.get(12).get("fictional").asBoolean()).isTrue();

        var epoch = send("GET", "/api/v1/epochs/2006", null);
        assertThat(epoch.statusCode()).isEqualTo(200);
        assertThat(json.readTree(epoch.body()).get("title").asString()).isEqualTo("wiiiii tweet");
        var salle = send("GET", "/api/v1/epochs/2019", null);
        assertThat(salle.statusCode()).isEqualTo(200);
        assertThat(json.readTree(salle.body()).get("title").asString()).isEqualTo("Le Mur");
        assertThat(send("GET", "/api/v1/epochs/2007", null).statusCode()).isEqualTo(404);
    }

    @Test
    void persistsAppearanceAndRejectsAnOutdatedVersion() throws Exception {
        var initial = """
                {"appearance":{"name":"Sam","color":"#12ab34","accessory":"Casque"}}
                """;
        var created = send("POST", "/api/v1/characters", initial);
        assertThat(created.statusCode()).isEqualTo(201);
        var character = json.readTree(created.body());
        var url = "/api/v1/characters/" + character.get("id").asString();
        assertThat(created.headers().firstValue("Location")).contains(url);
        assertThat(character.get("version").asLong()).isZero();

        var update = """
                {"appearance":{"name":"Sam","color":"#ffeeaa","accessory":null},"version":0}
                """;
        var updated = send("PUT", url, update);
        assertThat(updated.statusCode()).isEqualTo(200);
        assertThat(json.readTree(updated.body()).get("version").asLong()).isEqualTo(1);
        assertThat(send("PUT", url, update).statusCode()).isEqualTo(409);

        var stored = send("GET", url, null);
        assertThat(stored.statusCode()).isEqualTo(200);
        var appearance = json.readTree(stored.body()).get("appearance");
        assertThat(appearance.get("color").asString()).isEqualTo("#FFEEAA");
        assertThat(appearance.get("accessory").isNull()).isTrue();
        assertThat(send("PUT", "/api/v1/characters/" + UUID.randomUUID(), update).statusCode()).isEqualTo(404);
        assertThat(send("POST", "/api/v1/characters", initial.replace("#12ab34", "blue")).statusCode())
                .isEqualTo(400);
    }

    @Test
    void registersUniqueAccountsAndRestoresSessionsUntilLogout() throws Exception {
        var credentials = """
                {"username":"Musee_2006","password":"Portail-Musee-2006"}
                """;
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(401);
        assertThat(sendRaw("POST", "/api/v1/auth/register", credentials, null, null).statusCode()).isEqualTo(403);

        send("GET", "/api/v1/auth/csrf", null);
        var anonymousSession = sessionCookie();
        var registered = send("POST", "/api/v1/auth/register", credentials);
        assertThat(registered.statusCode()).isEqualTo(201);
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(401);
        assertThat(send("GET", "/api/v1/auth/admin/requests", null).statusCode()).isEqualTo(401);
        var id = json.readTree(registered.body()).get("id").asString();
        assertThat(json.readTree(send("GET", "/api/v1/auth/tracking", null).body()).get("status").asString()).isEqualTo("SENT");
        assertThat(jdbc.sql("SELECT count(*) FROM accounts WHERE username_key = 'musee_2006'")
                .query(Long.class).single()).isZero();

        var admin = administrator();
        decide(admin, id, "REVIEW", 200);
        decide(admin, id, "SENT", 200);
        decide(admin, id, "PAUSED", 200);
        decide(admin, id, "APPROVED", 409);
        assertThat(json.readTree(send("GET", "/api/v1/auth/tracking", null).body()).get("status").asString()).isEqualTo("PAUSED");
        decide(admin, id, "REVIEW", 200);
        decide(admin, id, "APPROVED", 200);
        assertThat(json.readTree(send("GET", "/api/v1/auth/tracking", null).body()).get("status").asString()).isEqualTo("APPROVED");
        var activation = send("POST", "/api/v1/auth/login", credentials);
        assertThat(activation.statusCode()).isEqualTo(200);
        assertThat(json.readTree(activation.body()).get("timeline").get("welcomePending").asBoolean()).isTrue();
        assertThat(send("GET", "/api/v1/auth/admin/requests", null).statusCode()).isEqualTo(403);
        assertThat(send("POST", "/api/v1/auth/welcome", null).statusCode()).isEqualTo(204);
        var session = sessionCookie();
        assertThat(session.getValue()).isNotEqualTo(anonymousSession.getValue());
        assertThat(session.isHttpOnly()).isTrue();
        assertThat(session.getMaxAge()).isEqualTo(2_592_000);

        var restored = send("GET", "/api/v1/auth/session", null);
        assertThat(restored.statusCode()).isEqualTo(200);
        assertThat(json.readTree(restored.body()).get("username").asString()).isEqualTo("Musee_2006");
        assertThat(jdbc.sql("SELECT count(*) FROM spring_session WHERE principal_name = 'Musee_2006'")
                .query(Long.class).single()).isEqualTo(1);
        assertThat(jdbc.sql("SELECT password_hash FROM accounts WHERE username_key = 'musee_2006'")
                .query(String.class).single()).isNotBlank().isNotEqualTo("Portail-Musee-2006");

        var saved = send("PUT", "/api/v1/progress", "{\"year\":2024}");
        assertThat(saved.statusCode()).as(saved.body()).isEqualTo(200);
        assertThat(send("PUT", "/api/v1/progress", "{\"year\":2008}").statusCode()).isEqualTo(200);
        assertThat(send("PUT", "/api/v1/progress", "{\"year\":2007}").statusCode()).isEqualTo(400);

        var duplicate = send("POST", "/api/v1/auth/register", credentials.replace("Musee_2006", "musee_2006"));
        assertThat(duplicate.statusCode()).isEqualTo(409);
        assertThat(json.readTree(duplicate.body()).get("detail").asString()).isEqualTo("Ce pseudo est déjà utilisé.");
        assertThat(send("POST", "/api/v1/auth/logout", null).statusCode()).isEqualTo(204);
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(401);

        var wrong = send("POST", "/api/v1/auth/login", credentials.replace("Portail-Musee-2006", "MotDePasseIncorrect"));
        assertThat(wrong.statusCode()).isEqualTo(401);
        var loggedIn = send("POST", "/api/v1/auth/login", credentials.replace("Musee_2006", "musee_2006"));
        assertThat(loggedIn.statusCode()).isEqualTo(200);
        assertThat(json.readTree(loggedIn.body()).get("year").asInt()).isEqualTo(2024);
        assertThat(json.readTree(loggedIn.body()).get("username").asString()).isEqualTo("Musee_2006");
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(200);
    }

    @Test
    void resetsOnlyTheSignedInPlayersProgress() throws Exception {
        var player = UUID.randomUUID();
        var otherPlayer = UUID.randomUUID();
        var hash = passwords.encode("Portail-Musee-2006");
        jdbc.sql("""
                INSERT INTO accounts (id, username, username_key, password_hash)
                VALUES (:player, 'Musee_Reset', 'musee_reset', :hash),
                       (:other, 'Musee_Autre', 'musee_autre', :hash)
                """).param("player", player).param("other", otherPlayer).param("hash", hash).update();
        jdbc.sql("INSERT INTO visit_progress (account_id, year) VALUES (:other, 2019)")
                .param("other", otherPlayer).update();

        assertThat(send("DELETE", "/api/v1/progress", null).statusCode()).isEqualTo(401);
        assertThat(send("POST", "/api/v1/auth/login",
                "{\"username\":\"Musee_Reset\",\"password\":\"Portail-Musee-2006\"}").statusCode()).isEqualTo(200);
        assertThat(send("PUT", "/api/v1/progress", "{\"year\":2008,\"finale\":false}").statusCode()).isEqualTo(200);
        assertThat(sendRaw("DELETE", "/api/v1/progress", null, null, null).statusCode()).isEqualTo(403);

        var reset = send("DELETE", "/api/v1/progress", null);
        assertThat(reset.statusCode()).isEqualTo(200);
        assertThat(json.readTree(reset.body()).get("year").asInt()).isEqualTo(2006);
        assertThat(json.readTree(send("GET", "/api/v1/auth/session", null).body()).get("year").asInt()).isEqualTo(2006);
        assertThat(jdbc.sql("SELECT year FROM visit_progress WHERE account_id = :other")
                .param("other", otherPlayer).query(Integer.class).single()).isEqualTo(2019);
        assertThat(json.readTree(send("PUT", "/api/v1/progress", "{\"year\":2008,\"finale\":false}").body()).get("year").asInt()).isEqualTo(2008);
    }

    @Test
    void storesTheSignedInAvatarAndRotatesCredentials() throws Exception {
        var credentials = """
                {"username":"Avatar_test","password":"Portail-Musee-2026"}
                """;
        var appearance = """
                {"name":"Lina","gender":"feminin","skinColor":"#975F4B","hairColor":"#231514",
                 "hairStyle":"boucle","outfitColor":"#9F461F","accessory":"lunettes"}
                """;
        assertThat(send("PUT", "/api/v1/avatar", appearance).statusCode()).isEqualTo(401);
        activate(credentials);
        assertThat(send("GET", "/api/v1/avatar", null).statusCode()).isEqualTo(404);
        var saved = send("PUT", "/api/v1/avatar", appearance);
        assertThat(saved.statusCode()).as(saved.body()).isEqualTo(200);
        assertThat(json.readTree(saved.body()).get("hairStyle").asString()).isEqualTo("boucle");
        assertThat(send("PUT", "/api/v1/avatar", appearance.replace("boucle", "invalide")).statusCode()).isEqualTo(400);

        var password = """
                {"currentPassword":"Portail-Musee-2026","newPassword":"Nouveau-Portail-2026"}
                """;
        assertThat(send("PUT", "/api/v1/auth/password", password.replace("Portail-Musee-2026", "incorrect")).statusCode())
                .isEqualTo(403);
        assertThat(send("PUT", "/api/v1/auth/password", password).statusCode()).isEqualTo(204);
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(401);
        assertThat(send("POST", "/api/v1/auth/login", credentials).statusCode()).isEqualTo(401);
        var updated = credentials.replace("Portail-Musee-2026", "Nouveau-Portail-2026");
        assertThat(send("POST", "/api/v1/auth/login", updated).statusCode()).isEqualTo(200);
        var avatar = send("GET", "/api/v1/avatar", null);
        assertThat(json.readTree(avatar.body()).get("name").asString()).isEqualTo("Lina");

        assertThat(send("POST", "/api/v1/auth/logout", null).statusCode()).isEqualTo(204);
        activate(credentials.replace("Avatar_test", "Autre_joueur"));
        assertThat(send("GET", "/api/v1/avatar", null).statusCode()).isEqualTo(404);
    }

    @Test
    void registersAnAccountWithItsAvatar() throws Exception {
        var registration = """
                {"username":"Avatar_inscription","password":"Portail-Musee-2026",
                 "avatar":{"name":"Lina","gender":"feminin","skinColor":"#975F4B","hairColor":"#231514",
                 "hairStyle":"boucle","outfitColor":"#9F461F","accessory":"lunettes"}}
                """;
        assertThat(send("POST", "/api/v1/auth/register", registration.replace("boucle", "invalide"))
                .statusCode()).isEqualTo(400);
        activate(registration);
        var avatar = send("GET", "/api/v1/avatar", null);
        assertThat(avatar.statusCode()).isEqualTo(200);
        assertThat(json.readTree(avatar.body()).get("name").asString()).isEqualTo("Lina");
    }

    @Test
    void refusesRequestsAndKeepsTrackingSeparateFromAccountAccess() throws Exception {
        var credentials = "{\"username\":\"Test_refus\",\"password\":\"Portail-Musee-2026\"}";
        var created = send("POST", "/api/v1/auth/register", credentials);
        assertThat(created.statusCode()).isEqualTo(201);
        var id = json.readTree(created.body()).get("id").asString();
        var admin = administrator();
        decide(admin, id, "REJECTED", 200);
        decide(admin, id, "APPROVED", 409);
        assertThat(send("POST", "/api/v1/auth/logout", null).statusCode()).isEqualTo(204);
        assertThat(send("GET", "/api/v1/auth/tracking", null).statusCode()).isEqualTo(404);
        var recovered = send("POST", "/api/v1/auth/login", credentials);
        assertThat(recovered.statusCode()).isEqualTo(200);
        assertThat(json.readTree(recovered.body()).get("status").asString()).isEqualTo("REJECTED");
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(401);
    }

    @Test
    void remindsClosesExportsAndPurgesOnSchedule() throws Exception {
        var credentials = "{\"username\":\"Test_fermeture\",\"password\":\"Portail-Musee-2026\"}";
        activate(credentials);
        var deadline = OffsetDateTime.now().plusDays(2);
        var settings = json.writeValueAsString(java.util.Map.of("closeAt", deadline.toString(), "retention", "LONG"));
        assertThat(send("PUT", "/api/v1/auth/closure", settings).statusCode()).isEqualTo(200);
        assertThat(json.readTree(send("DELETE", "/api/v1/auth/closure", null).body()).get("closeAt").isNull()).isTrue();
        assertThat(send("PUT", "/api/v1/auth/closure", settings).statusCode()).isEqualTo(200);
        jdbc.sql("UPDATE accounts SET close_at = now() + interval '12 hours' WHERE username = 'Test_fermeture'").update();
        lifecycle.processDeadlines();
        var timeline = json.readTree(send("GET", "/api/v1/auth/session", null).body()).get("timeline");
        assertThat(timeline.get("remindedAt").isNull()).isFalse();
        jdbc.sql("UPDATE accounts SET close_at = now() - interval '1 minute' WHERE username = 'Test_fermeture'").update();
        lifecycle.processDeadlines();
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(401);
        var archive = send("POST", "/api/v1/auth/login", credentials);
        assertThat(archive.statusCode()).isEqualTo(200);
        assertThat(json.readTree(archive.body()).get("purgeAt").isString()).isTrue();
        assertThat(send("GET", "/api/v1/auth/session", null).statusCode()).isEqualTo(401);
        jdbc.sql("UPDATE accounts SET closed_at = now() - interval '31 days' WHERE username = 'Test_fermeture'").update();
        lifecycle.processDeadlines();
        assertThat(send("POST", "/api/v1/auth/login", credentials).statusCode()).isEqualTo(401);
    }

    private HttpClient administrator() throws Exception {
        var client = HttpClient.newBuilder()
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
        var response = send(client, "POST", "/api/v1/auth/login",
                "{\"username\":\"Test_admin\",\"password\":\"Admin-portail-test\"}");
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(json.readTree(response.body()).get("administrator").asBoolean()).isTrue();
        return client;
    }

    private void decide(HttpClient admin, String id, String status, int responseStatus) throws Exception {
        assertThat(send(admin, "PUT", "/api/v1/auth/admin/requests/" + id,
                "{\"status\":\"" + status + "\"}").statusCode()).isEqualTo(responseStatus);
    }

    private void activate(String registration) throws Exception {
        var created = send("POST", "/api/v1/auth/register", registration);
        assertThat(created.statusCode()).isEqualTo(201);
        decide(administrator(), json.readTree(created.body()).get("id").asString(), "APPROVED", 200);
        var result = send("POST", "/api/v1/auth/login", registration);
        assertThat(result.statusCode()).isEqualTo(200);
        assertThat(json.readTree(result.body()).get("year").isInt()).isTrue();
    }

    @Test
    void sharesPersistentRewardsBetweenShopAndCasino() throws Exception {
        var walletPath = "/api/v1/economy/wallet";
        var tractorPath = "/api/v1/economy/equipment/tracteur-menthe";
        var drawPath = "/api/v1/economy/echoes/" + UUID.randomUUID();
        var credentials = """
                {"username":"Musee_Jetons","password":"Portail-Musee-2026"}
                """;
        jdbc.sql("""
                INSERT INTO accounts (id, username, username_key, password_hash)
                VALUES (:id, 'Musee_Jetons', 'musee_jetons', :hash)
                """).param("id", UUID.randomUUID())
                .param("hash", passwords.encode("Portail-Musee-2026")).update();

        assertThat(send("GET", walletPath, null).statusCode()).isEqualTo(401);
        assertThat(send("POST", "/api/v1/auth/login", credentials).statusCode()).isEqualTo(200);
        assertThat(send("PUT", tractorPath, null).statusCode()).isEqualTo(409);
        assertThat(send("PUT", drawPath, null).statusCode()).isEqualTo(409);
        var firstPortal = "{\"year\":2008}";
        for (int attempt = 0; attempt < 2; attempt++) {
            var progress = send("PUT", "/api/v1/progress", firstPortal);
            assertThat(progress.statusCode()).isEqualTo(200);
            assertThat(json.readTree(progress.body()).get("wallet").get("balance").asInt()).isEqualTo(100);
        }

        for (int attempt = 0; attempt < 2; attempt++) {
            var purchase = send("PUT", tractorPath, null);
            assertThat(purchase.statusCode()).isEqualTo(200);
            var equipped = json.readTree(purchase.body());
            assertThat(equipped.get("balance").asInt()).isZero();
            assertThat(equipped.get("vehicle").asString()).isEqualTo("tracteur-menthe");
            assertThat(equipped.get("owned").get(0).asString()).isEqualTo("tracteur-menthe");
        }

        assertThat(send("DELETE", "/api/v1/progress", null).statusCode()).isEqualTo(200);
        assertThat(json.readTree(send("PUT", "/api/v1/progress", firstPortal).body())
                .get("wallet").get("balance").asInt()).isZero();
        var finalPortal = "{\"year\":2046,\"finale\":true}";
        for (int attempt = 0; attempt < 2; attempt++) {
            var finale = send("PUT", "/api/v1/progress", finalPortal);
            assertThat(finale.statusCode()).isEqualTo(200);
            assertThat(json.readTree(finale.body()).get("wallet").get("balance").asInt()).isEqualTo(1200);
        }

        var draw = send("PUT", drawPath, null);
        assertThat(draw.statusCode()).isEqualTo(200);
        var played = json.readTree(draw.body());
        int newBalance = 1199 + played.get("winnings").asInt();
        assertThat(played.get("wallet").get("balance").asInt()).isEqualTo(newBalance);
        assertThat(json.readTree(send("PUT", drawPath, null).body())).isEqualTo(played);

        assertThat(send("POST", "/api/v1/auth/logout", null).statusCode()).isEqualTo(204);
        assertThat(send("POST", "/api/v1/auth/login", credentials).statusCode()).isEqualTo(200);
        var restored = json.readTree(send("GET", walletPath, null).body());
        assertThat(restored.get("balance").asInt()).isEqualTo(newBalance);
        assertThat(restored.get("vehicle").asString()).isEqualTo("tracteur-menthe");

        var replay = """
                {"year":2008,"completionId":"%s"}
                """.formatted(UUID.randomUUID());
        for (int attempt = 0; attempt < 2; attempt++) {
            var replayed = send("PUT", "/api/v1/progress", replay);
            assertThat(replayed.statusCode()).isEqualTo(200);
            assertThat(json.readTree(replayed.body()).get("wallet").get("balance").asInt()).isEqualTo(newBalance + 20);
        }

        var krachPath = "/api/v1/economy/krach/" + UUID.randomUUID();
        assertThat(send("PUT", krachPath, "{\"action\":\"slots\",\"stake\":0}").statusCode()).isEqualTo(400);
        assertThat(send("PUT", krachPath, "{\"action\":\"slots\",\"stake\":10.5}").statusCode()).isEqualTo(400);
        var slots = send("PUT", krachPath, "{\"action\":\"slots\",\"stake\":11}");
        assertThat(slots.statusCode()).isEqualTo(200);
        var round = json.readTree(slots.body());
        assertThat(round.get("result").get("values").size()).isEqualTo(3);
        assertThat(round.get("wallet").get("balance").asInt())
                .isEqualTo(newBalance + 20 + round.get("result").get("net").asInt());
        assertThat(json.readTree(send("PUT", krachPath, "{\"action\":\"slots\",\"stake\":11}").body())).isEqualTo(round);

        var customDrawPath = "/api/v1/economy/echoes/" + UUID.randomUUID() + "/stake";
        int balance = round.get("wallet").get("balance").asInt();
        assertThat(send("PUT", customDrawPath, "{\"stake\":" + (balance + 1) + "}").statusCode()).isEqualTo(409);
        var customDraw = send("PUT", customDrawPath, "{\"stake\":13}");
        assertThat(customDraw.statusCode()).isEqualTo(200);
        var customResult = json.readTree(customDraw.body());
        int winnings = customResult.get("winnings").asInt();
        assertThat(winnings).isIn(0, 26, 104);
        assertThat(customResult.get("wallet").get("balance").asInt()).isEqualTo(balance - 13 + winnings);
        assertThat(json.readTree(send("PUT", customDrawPath, "{\"stake\":17}").body())).isEqualTo(customResult);
    }

    private java.net.HttpCookie sessionCookie() {
        return cookies.getCookieStore().getCookies().stream()
                .filter(cookie -> cookie.getName().equals("MUSEE_SESSION"))
                .findFirst().orElseThrow();
    }

    private HttpResponse<String> send(String method, String path, String body) throws IOException, InterruptedException {
        return send(http, method, path, body);
    }

    private HttpResponse<String> send(HttpClient client, String method, String path, String body)
            throws IOException, InterruptedException {
        if (method.equals("GET")) {
            return sendRaw(client, method, path, body, null, null);
        }
        var csrf = json.readTree(send(client, "GET", "/api/v1/auth/csrf", null).body());
        return sendRaw(client, method, path, body, csrf.get("headerName").asString(), csrf.get("token").asString());
    }

    private HttpResponse<String> sendRaw(String method, String path, String body, String csrfHeader, String csrfToken)
            throws IOException, InterruptedException {
        return sendRaw(http, method, path, body, csrfHeader, csrfToken);
    }

    private HttpResponse<String> sendRaw(HttpClient client, String method, String path, String body,
                                         String csrfHeader, String csrfToken) throws IOException, InterruptedException {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
        if (csrfHeader != null) {
            request.header(csrfHeader, csrfToken);
        }
        if (body != null) {
            request.header("Content-Type", "application/json");
        }
        request.method(method, body == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(body));
        return client.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
