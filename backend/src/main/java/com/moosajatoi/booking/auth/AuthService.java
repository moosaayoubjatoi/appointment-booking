package com.moosajatoi.booking.auth;

import java.time.Clock;
import java.time.LocalDateTime;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.moosajatoi.booking.auth.AuthDtos.LoginRequest;
import com.moosajatoi.booking.auth.AuthDtos.RegisterRequest;
import com.moosajatoi.booking.auth.AuthDtos.TokenResponse;
import com.moosajatoi.booking.auth.AuthDtos.UserView;
import com.moosajatoi.booking.common.ConflictException;
import com.moosajatoi.booking.common.NotFoundException;

/** Registration and login. New accounts are always customers; the admin account is created at start-up. */
@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final Clock clock;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, TokenService tokens, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.clock = clock;
    }

    @Transactional
    public TokenResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with this email already exists.");
        }
        User user = users.save(new User(email, passwordEncoder.encode(req.password()), req.fullName().trim(),
                Role.CUSTOMER, LocalDateTime.now(clock)));
        return new TokenResponse(tokens.createToken(user), UserView.of(user));
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest req) {
        // Same message for "no such email" and "wrong password", so nobody can test which emails exist.
        User user = users.findByEmailIgnoreCase(req.email().trim())
                .filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> new BadCredentialsException("Email or password is wrong."));
        return new TokenResponse(tokens.createToken(user), UserView.of(user));
    }

    @Transactional(readOnly = true)
    public UserView me(long userId) {
        return users.findById(userId).map(UserView::of)
                .orElseThrow(() -> new NotFoundException("User not found."));
    }
}
