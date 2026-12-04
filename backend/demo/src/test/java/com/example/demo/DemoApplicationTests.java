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

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "server.servlet.session.cookie.secure=false")
@Testcontainers(disabledWithoutDocker = true)
class DemoApplicationTests {
    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17");

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcClient jdbc;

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
        assertThat(saved.statusCode()).isEqualTo(200);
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
    void storesTheSignedInAvatarAndRotatesCredentials() throws Exception {
        var credentials = """
                {"username":"Avatar_test","password":"Portail-Musee-2026"}
                """;
        var appearance = """
                {"name":"Lina","gender":"feminin","skinColor":"#975F4B","hairColor":"#231514",
                 "hairStyle":"boucle","outfitColor":"#9F461F","accessory":"lunettes"}
                """;
        assertThat(send("PUT", "/api/v1/avatar", appearance).statusCode()).isEqualTo(401);
        assertThat(send("POST", "/api/v1/auth/register", credentials).statusCode()).isEqualTo(201);
        assertThat(send("GET", "/api/v1/avatar", null).statusCode()).isEqualTo(404);
        var saved = send("PUT", "/api/v1/avatar", appearance);
        assertThat(saved.statusCode()).isEqualTo(200);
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
        assertThat(send("POST", "/api/v1/auth/register", credentials.replace("Avatar_test", "Autre_joueur"))
                .statusCode()).isEqualTo(201);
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
        assertThat(send("POST", "/api/v1/auth/register", registration).statusCode()).isEqualTo(201);
        var avatar = send("GET", "/api/v1/avatar", null);
        assertThat(avatar.statusCode()).isEqualTo(200);
        assertThat(json.readTree(avatar.body()).get("name").asString()).isEqualTo("Lina");
    }

    private java.net.HttpCookie sessionCookie() {
        return cookies.getCookieStore().getCookies().stream()
                .filter(cookie -> cookie.getName().equals("MUSEE_SESSION"))
                .findFirst().orElseThrow();
    }

    private HttpResponse<String> send(String method, String path, String body) throws IOException, InterruptedException {
        if (method.equals("GET")) {
            return sendRaw(method, path, body, null, null);
        }
        var csrf = json.readTree(send("GET", "/api/v1/auth/csrf", null).body());
        return sendRaw(method, path, body, csrf.get("headerName").asString(), csrf.get("token").asString());
    }

    private HttpResponse<String> sendRaw(String method, String path, String body, String csrfHeader, String csrfToken)
            throws IOException, InterruptedException {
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
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
