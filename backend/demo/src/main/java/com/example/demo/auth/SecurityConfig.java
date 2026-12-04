package com.example.demo.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;

import java.util.List;

@Configuration(proxyBeanMethods = false)
class SecurityConfig {
    @Bean
    PasswordEncoder passwordEncoder() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    AuthenticationManager authenticationManager(UserDetailsService accounts, PasswordEncoder passwords) {
        var provider = new DaoAuthenticationProvider(accounts);
        provider.setPasswordEncoder(passwords);
        return new ProviderManager(provider);
    }

    @Bean
    HttpSessionSecurityContextRepository securityContexts() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    HttpSessionCsrfTokenRepository csrfTokens() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    SessionAuthenticationStrategy sessionAuthentication(HttpSessionCsrfTokenRepository csrfTokens) {
        return new CompositeSessionAuthenticationStrategy(List.of(
                new ChangeSessionIdAuthenticationStrategy(),
                new CsrfAuthenticationStrategy(csrfTokens)));
    }

    @Bean
    ApplicationRunner provisionAdministrator(JdbcClient jdbc, PasswordEncoder passwords,
            @Value("${MUSEUM_ADMIN_USERNAME:}") String username,
            @Value("${MUSEUM_ADMIN_PASSWORD:}") String password) {
        return args -> {
            if (username.isBlank() && password.isEmpty()) return;
            if (!username.matches("[A-Za-z0-9_-]{3,24}") || password.length() < 12 || password.length() > 128) {
                throw new IllegalStateException("Renseignez un pseudo valide et un mot de passe administrateur de 12 à 128 caractères.");
            }
            var key = AccountService.key(username);
            if (jdbc.sql("SELECT EXISTS (SELECT 1 FROM administrator_bootstrap WHERE key_hash = sha256(convert_to(:key, 'UTF8')))")
                    .param("key", key).query(Boolean.class).single()) return;
            jdbc.sql("""
                    INSERT INTO accounts (id, username, username_key, password_hash, administrator)
                    SELECT :id, :username, :key, :hash, true
                    WHERE NOT EXISTS (SELECT 1 FROM account_requests WHERE username_key = :key)
                    ON CONFLICT (username_key) DO NOTHING
                    """).param("id", java.util.UUID.randomUUID()).param("username", username).param("key", key)
                    .param("hash", passwords.encode(password)).update();
            if (!jdbc.sql("SELECT EXISTS (SELECT 1 FROM accounts WHERE username_key = :key AND administrator)")
                    .param("key", key).query(Boolean.class).single()) {
                throw new IllegalStateException("Le pseudo administrateur est déjà réservé.");
            }
            jdbc.sql("""
                    INSERT INTO administrator_bootstrap VALUES (sha256(convert_to(:key, 'UTF8')))
                    ON CONFLICT DO NOTHING
                    """).param("key", key).update();
        };
    }

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, HttpSessionSecurityContextRepository contexts,
                                    HttpSessionCsrfTokenRepository csrfTokens, AccountRepository accounts) throws Exception {
        return http
                .securityContext(config -> config.securityContextRepository(contexts))
                .csrf(config -> config.csrfTokenRepository(csrfTokens))
                .requestCache(config -> config.disable())
                .exceptionHandling(config -> config.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .authorizeHttpRequests(config -> config
                        .requestMatchers("/api/v1/auth/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/v1/economy/catalog").permitAll()
                        .requestMatchers("/api/v1/auth/session", "/api/v1/auth/password", "/api/v1/auth/closure",
                                "/api/v1/auth/welcome", "/api/v1/progress", "/api/v1/avatar", "/api/v1/economy/**")
                        .access((authentication, context) -> {
                            var player = authentication.get();
                            return new AuthorizationDecision(player.getAuthorities().stream()
                                    .anyMatch(role -> role.getAuthority().equals("ROLE_PLAYER"))
                                    && accounts.active(player.getName()));
                        })
                        .anyRequest().permitAll())
                .logout(config -> config
                        .logoutUrl("/api/v1/auth/logout")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .build();
    }
}
