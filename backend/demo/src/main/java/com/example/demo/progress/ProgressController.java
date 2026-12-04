package com.example.demo.progress;

import java.security.Principal;
import java.util.UUID;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class ProgressController {
    private final ProgressService progress;

    ProgressController(ProgressService progress) {
        this.progress = progress;
    }

    @GetMapping("/api/v1/progress")
    ProgressData read(Principal player) {
        return new ProgressData(progress.findYear(player.getName()));
    }

    @PutMapping("/api/v1/progress")
    ProgressService.SavedProgress save(Principal player, @RequestBody ProgressRequest request) {
        return progress.saveYear(player.getName(), request.year(), Boolean.TRUE.equals(request.finale()), request.completionId());
    }

    @DeleteMapping("/api/v1/progress")
    ProgressData reset(Principal player) {
        return new ProgressData(progress.resetYear(player.getName()));
    }

    record ProgressRequest(int year, Boolean finale, UUID completionId) {
    }

    record ProgressData(int year) {
    }
}
