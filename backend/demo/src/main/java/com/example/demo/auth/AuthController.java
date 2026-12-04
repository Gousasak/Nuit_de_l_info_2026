package com.example.demo.auth;

import com.example.demo.characters.Avatar;
import com.example.demo.progress.ProgressService;

import java.security.Principal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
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
    private final AccountLifecycle lifecycle;
    private static final String TRACKING = "accountRequest";
    private final AuthenticationManager authentication;
    private final SessionAuthenticationStrategy sessionAuthentication;
    private final HttpSessionSecurityContextRepository contexts;

    AuthController(AccountService accounts, ProgressService progress, AccountLifecycle lifecycle,
                   AuthenticationManager authentication,
                   SessionAuthenticationStrategy sessionAuthentication,
                   HttpSessionSecurityContextRepository contexts) {
        this.accounts = accounts;
        this.progress = progress;
        this.lifecycle = lifecycle;
        this.authentication = authentication;
        this.sessionAuthentication = sessionAuthentication;
        this.contexts = contexts;
    }

    @GetMapping("/csrf")
    CsrfToken csrf(CsrfToken token) {
        return token;
    }

    @GetMapping("/session")
    AccountView session(Authentication player) {
        return new AccountView(player.getName(), progress.findYear(player.getName()),
                player.getAuthorities().stream().anyMatch(role -> role.getAuthority().equals("ROLE_ADMIN")),
                lifecycle.timeline(player.getName()));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AccountLifecycle.RequestView register(@Valid @RequestBody Registration credentials, HttpServletRequest request) {
        var tracking = lifecycle.request(credentials.username(), credentials.password(), credentials.avatar());
        request.getSession().setAttribute(TRACKING, tracking.id());
        return tracking;
    }

    @GetMapping("/tracking")
    AccountLifecycle.RequestView track(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null || !(session.getAttribute(TRACKING) instanceof UUID id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return lifecycle.track(id);
    }

    @PostMapping("/login")
    Object login(@Valid @RequestBody Credentials credentials,
                 HttpServletRequest request, HttpServletResponse response) {
        try {
            var player = authentication.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(
                    credentials.username(), credentials.password()));
            return startSession(player, request, response);
        } catch (BadCredentialsException e) {
            var archive = lifecycle.recoverArchive(credentials.username(), credentials.password());
            if (archive.isPresent()) return archive.get();
            var tracking = lifecycle.recover(credentials.username(), credentials.password())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Pseudo ou mot de passe incorrect."));
            request.getSession().setAttribute(TRACKING, tracking.id());
            return tracking;
        }
    }

    @GetMapping("/admin/requests")
    List<AccountLifecycle.RequestView> requests() {
        return lifecycle.requests();
    }

    @PutMapping("/admin/requests/{id}")
    AccountLifecycle.RequestView decide(@PathVariable UUID id, @Valid @RequestBody Decision decision) {
        return lifecycle.decide(id, decision.status());
    }

    @PutMapping("/closure")
    AccountLifecycle.AccountTimeline schedule(Principal player, @Valid @RequestBody Closure closure) {
        return lifecycle.schedule(player.getName(), closure.closeAt(), closure.retention());
    }

    @DeleteMapping("/closure")
    AccountLifecycle.AccountTimeline cancel(Principal player) {
        return lifecycle.cancel(player.getName());
    }

    @PostMapping("/welcome")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void acknowledgeWelcome(Principal player) {
        lifecycle.acknowledgeWelcome(player.getName());
    }

    record Decision(@NotNull AccountLifecycle.Status status) {}
    record Closure(@NotNull OffsetDateTime closeAt, @NotNull AccountLifecycle.Retention retention) {}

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

    private AccountView startSession(Authentication player, HttpServletRequest request, HttpServletResponse response) {
        sessionAuthentication.onAuthentication(player, request, response);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(player);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        request.getSession().removeAttribute(TRACKING);
        return session(player);
    }

    record Registration(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{3,24}") String username,
            @NotBlank @Size(min = 8, max = 128) String password,
            @Valid Avatar avatar) {
    }

    record Credentials(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{3,24}") String username,
            @NotBlank @Size(max = 128) String password) {
    }

    record AccountView(String username, int year, boolean administrator, AccountLifecycle.AccountTimeline timeline) {
    }
}
