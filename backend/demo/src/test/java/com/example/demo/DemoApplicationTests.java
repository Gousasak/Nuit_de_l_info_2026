package com.example.demo;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers(disabledWithoutDocker = true)
class DemoApplicationTests {
    @Container
    @ServiceConnection
    static final PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17");

    @LocalServerPort
    private int port;

    private final HttpClient http = HttpClient.newHttpClient();
    private final JsonMapper json = new JsonMapper();

    @Test
    void servesSeededEpochsInOrder() throws Exception {
        var response = send("GET", "/api/v1/epochs", null);
        assertThat(response.statusCode()).isEqualTo(200);
        var epochs = json.readTree(response.body());
        assertThat(epochs.size()).isEqualTo(11);
        assertThat(epochs.get(0).get("year").asInt()).isEqualTo(2006);
        assertThat(epochs.get(10).get("year").asInt()).isEqualTo(2046);
        assertThat(epochs.get(10).get("fictional").asBoolean()).isTrue();

        var epoch = send("GET", "/api/v1/epochs/2006", null);
        assertThat(epoch.statusCode()).isEqualTo(200);
        assertThat(json.readTree(epoch.body()).get("title").asString()).isEqualTo("wiiiii tweet");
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

    private HttpResponse<String> send(String method, String path, String body) throws IOException, InterruptedException {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path));
        if (body != null) {
            request.header("Content-Type", "application/json");
        }
        request.method(method, body == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(body));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
