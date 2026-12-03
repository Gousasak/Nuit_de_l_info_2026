package com.example.demo.characters;

import java.net.URI;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping(CharacterController.BASE_PATH)
class CharacterController {
    static final String BASE_PATH = "/api/v1/characters";

    private final CharacterService characters;

    CharacterController(CharacterService characters) {
        this.characters = characters;
    }

    @GetMapping("/{id}")
    PlayerCharacter get(@PathVariable UUID id) {
        return characters.findById(id).orElseThrow(CharacterController::notFound);
    }

    @PostMapping
    ResponseEntity<PlayerCharacter> create(@Valid @RequestBody CreateCharacter request) {
        var character = characters.create(request.appearance());
        return ResponseEntity.created(URI.create(BASE_PATH + "/" + character.id())).body(character);
    }

    @PutMapping("/{id}")
    PlayerCharacter update(@PathVariable UUID id, @Valid @RequestBody UpdateCharacter request) {
        return characters.update(id, request.appearance(), request.version())
                .orElseThrow(CharacterController::notFound);
    }

    @ExceptionHandler(CharacterService.StaleVersionException.class)
    ProblemDetail conflict() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "Ce personnage a été modifié. Rechargez sa version avant de réessayer.");
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Personnage introuvable.");
    }

    record CreateCharacter(@NotNull @Valid Appearance appearance) {
    }

    record UpdateCharacter(@NotNull @Valid Appearance appearance, @NotNull @PositiveOrZero Long version) {
    }
}
