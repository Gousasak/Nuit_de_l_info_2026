package com.example.demo.auth;

import com.example.demo.characters.Avatar;
import com.example.demo.progress.ProgressService;

import java.security.Principal;
import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {
    private final AccountService accounts;
    private final ProgressService progress;
    private final AuthenticationManager authentication;
    private final SessionAuthenticationStrategy sessionAuthentication;
    private final HttpSessionSecurityContextRepository contexts;

    AuthController(AccountService accounts, ProgressService progress, AuthenticationManager authentication,
                   SessionAuthenticationStrategy sessionAuthentication,
                   HttpSessionSecurityContextRepository contexts) {
        this.accounts = accounts;
        this.progress = progress;
        this.authentication = authentication;
        this.sessionAuthentication = sessionAuthentication;
        this.contexts = contexts;
    }

    @GetMapping("/csrf")
    CsrfToken csrf(CsrfToken token) {
        return token;
    }

    @GetMapping("/session")
    AccountView session(Principal principal) {
        return new AccountView(principal.getName(), progress.findYear(principal.getName()));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AccountView register(@Valid @RequestBody Registration credentials,
                         HttpServletRequest request, HttpServletResponse response) {
        if (credentials.password().length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le mot de passe doit contenir au moins 8 caractères.");
        }
        if (!accounts.register(credentials.username(), credentials.password(), credentials.avatar())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce pseudo est déjà utilisé.");
        }
        return startSession(credentials.username(), request, response);
    }

    @PostMapping("/login")
    AccountView login(@Valid @RequestBody Credentials credentials,
                      HttpServletRequest request, HttpServletResponse response) {
        try {
            var player = authentication.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(
                    credentials.username(), credentials.password()));
            return startSession(player.getName(), request, response);
        } catch (BadCredentialsException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Pseudo ou mot de passe incorrect.");
        }
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void changePassword(Principal player, @Valid @RequestBody PasswordChange change, HttpServletRequest request) {
        if (!accounts.changePassword(player.getName(), change.currentPassword(), change.newPassword())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Mot de passe actuel incorrect.");
        }
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
    }

    record PasswordChange(
            @NotBlank @Size(max = 128) String currentPassword,
            @NotBlank @Size(min = 8, max = 128) String newPassword) {
    }

    private AccountView startSession(String username, HttpServletRequest request, HttpServletResponse response) {
        var player = UsernamePasswordAuthenticationToken.authenticated(
                username, null, List.of(new SimpleGrantedAuthority("ROLE_PLAYER")));
        sessionAuthentication.onAuthentication(player, request, response);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(player);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        return new AccountView(username, progress.findYear(username));
    }

    record Registration(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{3,24}") String username,
            @NotBlank @Size(max = 128) String password,
            @Valid Avatar avatar) {
    }

    record Credentials(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{3,24}") String username,
            @NotBlank @Size(max = 128) String password) {
    }

    record AccountView(String username, int year) {
    }
}
