package com.example.demo.characters;

import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class AvatarRepository {
    private final JdbcClient jdbc;

    AvatarRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    Optional<Avatar> find(String username) {
        return jdbc.sql("""
                SELECT p.name, p.gender, p.skin_color, p.hair_color, p.hair_style, p.outfit_color, p.accessory
                FROM player_avatars p JOIN accounts a ON a.id = p.account_id
                WHERE a.username_key = lower(:username COLLATE "C")
                """).param("username", username).query(Avatar.class).optional();
    }

    Optional<Avatar> save(String username, Avatar avatar) {
        return jdbc.sql("""
                INSERT INTO player_avatars (account_id, name, gender, skin_color, hair_color, hair_style, outfit_color, accessory)
                SELECT id, :name, :gender, :skinColor, :hairColor, :hairStyle, :outfitColor, :accessory
                FROM accounts WHERE username_key = lower(:username COLLATE "C")
                ON CONFLICT (account_id) DO UPDATE SET
                    name = excluded.name, gender = excluded.gender, skin_color = excluded.skin_color,
                    hair_color = excluded.hair_color, hair_style = excluded.hair_style,
                    outfit_color = excluded.outfit_color, accessory = excluded.accessory
                RETURNING name, gender, skin_color, hair_color, hair_style, outfit_color, accessory
                """).param("username", username).param("name", avatar.name().strip())
                .param("gender", avatar.gender()).param("skinColor", avatar.skinColor())
                .param("hairColor", avatar.hairColor()).param("hairStyle", avatar.hairStyle())
                .param("outfitColor", avatar.outfitColor()).param("accessory", avatar.accessory())
                .query(Avatar.class).optional();
    }
}
