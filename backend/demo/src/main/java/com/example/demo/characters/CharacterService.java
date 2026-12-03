package com.example.demo.characters;

import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class CharacterService {
    private final CharacterRepository characters;

    CharacterService(CharacterRepository characters) {
        this.characters = characters;
    }

    Optional<PlayerCharacter> findById(UUID id) {
        return characters.findById(id);
    }

    PlayerCharacter create(Appearance appearance) {
        return characters.insert(UUID.randomUUID(), normalize(appearance));
    }

    @Transactional
    public Optional<PlayerCharacter> update(UUID id, Appearance appearance, long version) {
        var updated = characters.update(id, normalize(appearance), version);
        if (updated.isEmpty() && characters.findById(id).isPresent()) {
            throw new StaleVersionException();
        }
        return updated;
    }

    private Appearance normalize(Appearance appearance) {
        var accessory = appearance.accessory();
        return new Appearance(
                appearance.name().strip(),
                appearance.color().toUpperCase(Locale.ROOT),
                accessory == null || accessory.isBlank() ? null : accessory.strip());
    }

    static class StaleVersionException extends RuntimeException {
    }
}
