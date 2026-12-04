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

    boolean register(String username, String password) {
        return accounts.insert(username, key(username), passwords.encode(password));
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
                .map(account -> User.withUsername(account.username())
                        .password(account.passwordHash())
                        .roles("PLAYER")
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException("Compte introuvable."));
    }

    private static String key(String username) {
        return username.toLowerCase(Locale.ROOT);
    }
}
