package com.example.demo.progress;

import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
class ProgressController {
    private final ProgressService progress;

    ProgressController(ProgressService progress) {
        this.progress = progress;
    }

    @PutMapping("/api/v1/progress")
    ProgressData save(Principal player, @RequestBody ProgressData request) {
        int saved = progress.saveYear(player.getName(), request.year());
        if (saved == 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escale inconnue.");
        return new ProgressData(saved);
    }

    record ProgressData(int year) {
    }
}
