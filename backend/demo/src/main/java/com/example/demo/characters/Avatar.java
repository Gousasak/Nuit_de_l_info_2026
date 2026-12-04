package com.example.demo.characters;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record Avatar(
        @NotBlank @Size(max = 60) String name,
        @NotBlank @Pattern(regexp = "neutre|feminin|masculin") String gender,
        @NotBlank @Pattern(regexp = "#[0-9a-fA-F]{6}") String skinColor,
        @NotBlank @Pattern(regexp = "#[0-9a-fA-F]{6}") String hairColor,
        @NotBlank @Pattern(regexp = "court|long|boucle|rase") String hairStyle,
        @NotBlank @Pattern(regexp = "#[0-9a-fA-F]{6}") String outfitColor,
        @NotBlank @Pattern(regexp = "aucun|lunettes|casquette") String accessory) {
}
