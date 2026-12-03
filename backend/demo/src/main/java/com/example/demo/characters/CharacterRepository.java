package com.example.demo.characters;

import java.sql.Types;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class CharacterRepository {
    private static final RowMapper<PlayerCharacter> CHARACTER_MAPPER = (row, index) ->
            new PlayerCharacter(
                    row.getObject("id", UUID.class),
                    new Appearance(row.getString("name"), row.getString("color"), row.getString("accessory")),
                    row.getLong("version"));

    private final JdbcClient jdbc;

    CharacterRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    Optional<PlayerCharacter> findById(UUID id) {
        return jdbc.sql("SELECT id, name, color, accessory, version FROM player_characters WHERE id = :id")
                .param("id", id)
                .query(CHARACTER_MAPPER)
                .optional();
    }

    PlayerCharacter insert(UUID id, Appearance appearance) {
        return jdbc.sql("""
                INSERT INTO player_characters (id, name, color, accessory)
                VALUES (:id, :name, :color, :accessory)
                RETURNING id, name, color, accessory, version
                """)
                .param("id", id)
                .param("name", appearance.name())
                .param("color", appearance.color())
                .param("accessory", appearance.accessory(), Types.VARCHAR)
                .query(CHARACTER_MAPPER)
                .single();
    }

    Optional<PlayerCharacter> update(UUID id, Appearance appearance, long version) {
        return jdbc.sql("""
                UPDATE player_characters
                SET name = :name, color = :color, accessory = :accessory, version = version + 1
                WHERE id = :id AND version = :version
                RETURNING id, name, color, accessory, version
                """)
                .param("id", id)
                .param("name", appearance.name())
                .param("color", appearance.color())
                .param("accessory", appearance.accessory(), Types.VARCHAR)
                .param("version", version)
                .query(CHARACTER_MAPPER)
                .optional();
    }
}
