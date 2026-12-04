package com.example.demo.auth;

import com.example.demo.characters.Avatar;
import com.example.demo.characters.AvatarService;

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
    private final AvatarService avatars;

    AccountService(AccountRepository accounts, PasswordEncoder passwords, AvatarService avatars) {
        this.accounts = accounts;
        this.passwords = passwords;
        this.avatars = avatars;
    }

    @Transactional
    public boolean register(String username, String password, Avatar avatar) {
        if (!accounts.insert(username, key(username), passwords.encode(password))) return false;
        if (avatar != null) {
            avatars.save(username, avatar).orElseThrow(() -> new IllegalStateException("Avatar non enregistré."));
        }
        return true;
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
