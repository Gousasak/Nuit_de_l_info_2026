package com.example.demo.characters;

import java.util.UUID;

public record PlayerCharacter(UUID id, Appearance appearance, long version) {
}
