package com.example.demo.economy;

import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EconomyService {
    static final List<Item> CATALOG = List.of(
            new Item("tenue-classique", "Tenue personnelle", 0, false),
            new Item("tenue-aurore", "Veste Aurore", 80, false),
            new Item("tenue-nebuleuse", "Tenue Nébuleuse", 150, false),
            new Item("tenue-eclipse", "Combinaison Éclipse", 220, false),
            new Item("tracteur-classique", "Tracteur d’origine", 0, true),
            new Item("tracteur-menthe", "Tracteur Menthe", 100, true),
            new Item("tracteur-comete", "Tracteur Comète", 140, true),
            new Item("buggy", "Buggy des dunes", 180, true),
            new Item("navette", "Navette temporelle", 300, true));

    private static final String ECHO_SYMBOLS = "☀☾✦";

    private final SecureRandom random = new SecureRandom();
    private final EconomyRepository repository;

    EconomyService(EconomyRepository repository) {
        this.repository = repository;
    }

    public Wallet wallet(String username) {
        return repository.wallet(username).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    // Progress and wallet mutations share the account lock until their transaction commits.
    public UUID lockAccount(String username) {
        return repository.lockAccount(username).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    public void reward(UUID account, int year, boolean finale, boolean replayAllowed) {
        repository.reward(account, year, finale, replayAllowed);
    }

    @Transactional
    public Wallet equip(String username, String itemId) {
        var item = CATALOG.stream().filter(entry -> entry.id().equals(itemId)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var account = lockAccount(username);
        var wallet = wallet(username);
        if (item.id().equals(item.vehicle() ? wallet.vehicle() : wallet.outfit())) return wallet;

        int price = wallet.owned().contains(item.id()) ? 0 : item.price();
        ensureFunds(wallet, price);
        if (price > 0) repository.purchase(account, item.id());
        repository.equip(account, item.id(), item.vehicle(), price);
        return wallet(username);
    }

    @Transactional
    public DrawResult draw(String username, UUID id) {
        var account = lockAccount(username);
        var draw = repository.draw(account, id).orElseGet(() -> {
            ensureFunds(wallet(username), 1);
            var symbols = new StringBuilder(3);
            for (int reel = 0; reel < 3; reel++) {
                symbols.append(ECHO_SYMBOLS.charAt(random.nextInt(ECHO_SYMBOLS.length())));
            }
            int winnings = switch ((int) symbols.chars().distinct().count()) {
                case 1 -> 8;
                case 2 -> 2;
                default -> 0;
            };
            var result = new EconomyRepository.Draw(symbols.toString(), winnings);
            repository.recordDraw(account, id, result);
            return result;
        });
        return new DrawResult(draw.symbols(), draw.winnings(), wallet(username));
    }

    private void ensureFunds(Wallet wallet, int price) {
        if (wallet.balance() < price) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Solde insuffisant.");
        }
    }

    record Item(String id, String label, int price, boolean vehicle) {
    }

    record DrawResult(String symbols, int winnings, Wallet wallet) {
    }
}
