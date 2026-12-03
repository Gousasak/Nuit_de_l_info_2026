package com.example.demo.epochs;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/epochs")
class EpochController {
    private final EpochRepository epochs;

    EpochController(EpochRepository epochs) {
        this.epochs = epochs;
    }

    @GetMapping
    List<Epoch> list() {
        return epochs.findAll();
    }

    @GetMapping("/{year}")
    Epoch get(@PathVariable int year) {
        return epochs.findByYear(year)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Époque introuvable."));
    }
}
