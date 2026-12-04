package com.example.demo.characters;

import java.util.Optional;
import org.springframework.stereotype.Service;

@Service
public class AvatarService {
    private final AvatarRepository avatars;

    AvatarService(AvatarRepository avatars) {
        this.avatars = avatars;
    }

    public Optional<Avatar> find(String username) {
        return avatars.find(username);
    }

    public Optional<Avatar> save(String username, Avatar avatar) {
        return avatars.save(username, avatar);
    }
}
