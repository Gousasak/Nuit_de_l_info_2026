package com.example.demo.economy;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/economy")
class EconomyController {
    private final EconomyService economy;
    private final KrachService krach;

    EconomyController(EconomyService economy, KrachService krach) {
        this.economy = economy;
        this.krach = krach;
    }

    @GetMapping("/catalog")
    List<EconomyService.Item> catalog() {
        return EconomyService.CATALOG;
    }

    @GetMapping("/wallet")
    Wallet wallet(Principal player) {
        return economy.wallet(player.getName());
    }

    @PutMapping("/equipment/{item}")
    Wallet equip(Principal player, @PathVariable String item) {
        return economy.equip(player.getName(), item);
    }

    @PutMapping("/echoes/{id}")
    EconomyService.DrawResult draw(Principal player, @PathVariable UUID id) {
        return economy.draw(player.getName(), id, BigDecimal.ONE);
    }

    @PutMapping("/echoes/{id}/stake")
    EconomyService.DrawResult drawWithStake(Principal player, @PathVariable UUID id, @RequestBody DrawCommand command) {
        return economy.draw(player.getName(), id, command.stake());
    }

    record DrawCommand(BigDecimal stake) {}

    @GetMapping("/krach/blackjack")
    KrachService.Round blackjack(Principal player) {
        return krach.blackjack(player.getName());
    }

    @PutMapping("/krach/{id}")
    KrachService.Round play(Principal player, @PathVariable UUID id, @RequestBody KrachService.Command command) {
        return krach.play(player.getName(), id, command);
    }
}
