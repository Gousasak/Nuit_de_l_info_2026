package com.example.demo.auth;

import java.util.Locale;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class AccountService implements UserDetailsService {
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;

    AccountService(AccountRepository accounts, PasswordEncoder passwords) {
        this.accounts = accounts;
        this.passwords = passwords;
    }

    @Transactional
    public boolean changePassword(String username, String current, String replacement) {
        var account = accounts.findByUsernameKey(key(username));
        if (account.isEmpty() || !passwords.matches(current, account.get().passwordHash())) return false;
        if (!accounts.updatePassword(key(username), account.get().passwordHash(), passwords.encode(replacement))) {
            return false;
        }
        accounts.revokeSessions(account.get().username());
        return true;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        return accounts.findByUsernameKey(key(username))
                .filter(account -> accounts.active(account.username()))
                .map(account -> User.withUsername(account.username())
                        .password(account.passwordHash())
                        .roles(account.administrator() ? new String[]{"PLAYER", "ADMIN"} : new String[]{"PLAYER"})
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException("Compte introuvable."));
    }

    static String key(String username) {
        return username.toLowerCase(Locale.ROOT);
    }
}
