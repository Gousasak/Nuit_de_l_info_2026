package com.example.demo.progress;

import java.util.UUID;

import com.example.demo.economy.EconomyService;
import com.example.demo.economy.Wallet;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProgressService {
    private final ProgressRepository progress;

    private final EconomyService economy;

    ProgressService(ProgressRepository progress, EconomyService economy) {
        this.progress = progress;
        this.economy = economy;
    }

    public int findYear(String username) {
        return progress.findYear(username);
    }

    @Transactional
    public SavedProgress saveYear(String username, int year, boolean finale, UUID completionId) {
        if (finale && year != ProgressRepository.LAST_YEAR) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dernière escale requise.");
        }
        var account = economy.lockAccount(username);
        if (completionId != null && !progress.recordCompletion(account, completionId)) {
            return new SavedProgress(progress.findYear(username), economy.wallet(username));
        }
        int saved = progress.saveYear(username, year);
        if (saved == 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escale inconnue.");
        economy.reward(account, year, finale, completionId != null);
        return new SavedProgress(saved, economy.wallet(username));
    }

    @Transactional
    public int resetYear(String username) {
        economy.lockAccount(username);
        progress.delete(username);
        return ProgressRepository.FIRST_YEAR;
    }

    public record SavedProgress(int year, Wallet wallet) {
    }
}
