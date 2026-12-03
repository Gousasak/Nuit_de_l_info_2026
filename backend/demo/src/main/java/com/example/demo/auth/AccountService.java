package com.example.demo.auth;

import java.util.Locale;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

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
