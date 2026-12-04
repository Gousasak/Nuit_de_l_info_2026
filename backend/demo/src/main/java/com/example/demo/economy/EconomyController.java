package com.example.demo.economy;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/economy")
class EconomyController {
    private final EconomyService economy;

    EconomyController(EconomyService economy) {
        this.economy = economy;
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
        return economy.draw(player.getName(), id);
    }
}
