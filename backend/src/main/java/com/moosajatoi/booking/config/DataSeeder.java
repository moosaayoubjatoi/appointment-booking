package com.moosajatoi.booking.config;

import java.time.Clock;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.moosajatoi.booking.auth.Role;
import com.moosajatoi.booking.auth.User;
import com.moosajatoi.booking.auth.UserRepository;

/**
 * Runs once at start-up. Creates the shop owner account (and a sample customer to try the app with)
 * when no users exist yet. Passwords are hashed here, which plain SQL migrations cannot do.
 */
@Component
@Order(1)
public class DataSeeder implements ApplicationRunner {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final String adminEmail;
    private final String adminPassword;
    private final boolean sampleCustomer;

    public DataSeeder(UserRepository users, PasswordEncoder passwordEncoder, Clock clock,
                      @Value("${app.seed.admin-email}") String adminEmail,
                      @Value("${app.seed.admin-password}") String adminPassword,
                      @Value("${app.seed.sample-customer}") boolean sampleCustomer) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.sampleCustomer = sampleCustomer;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.count() > 0) {
            return;
        }
        LocalDateTime now = LocalDateTime.now(clock);
        users.save(new User(adminEmail, passwordEncoder.encode(adminPassword), "QuickCut owner", Role.ADMIN, now));
        if (sampleCustomer) {
            users.save(new User("anna@quickcut.test", passwordEncoder.encode("anna12345"), "Anna Becker",
                    Role.CUSTOMER, now));
        }
    }
}
