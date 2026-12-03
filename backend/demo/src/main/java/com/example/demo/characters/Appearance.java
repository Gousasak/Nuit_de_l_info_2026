package com.example.demo.characters;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record Appearance(
        @NotBlank @Size(max = 60) String name,
        @NotBlank @Pattern(regexp = "^#[0-9A-Fa-f]{6}$") String color,
        @Size(max = 40) String accessory) {
}
