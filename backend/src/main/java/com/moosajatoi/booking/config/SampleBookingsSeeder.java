package com.moosajatoi.booking.config;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.moosajatoi.booking.auth.Role;
import com.moosajatoi.booking.auth.User;
import com.moosajatoi.booking.auth.UserRepository;
import com.moosajatoi.booking.booking.BookingRepository;
import com.moosajatoi.booking.booking.BookingService;

/**
 * Live demo only (app.seed.sample-bookings=true): when the coming week has no bookings, books a few
 * appointments for three sample customers, so a visitor sees a realistic day instead of an empty one.
 * It books through BookingService, so every sample booking passes the same rules as a real one;
 * a time that does not fit (closed day, already past) is simply skipped.
 */
@Component
@Order(2) // after DataSeeder has created the accounts
@ConditionalOnProperty(name = "app.seed.sample-bookings", havingValue = "true")
public class SampleBookingsSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SampleBookingsSeeder.class);

    /** Service ids from the V2 migration: 1 Haircut, 2 Beard trim, 3 Haircut + beard, 4 Kids haircut. */
    private record Plan(String email, long serviceId, LocalTime start) {}

    private static final List<List<Plan>> DAY_PLANS = List.of(
            List.of(new Plan("lukas@quickcut.test", 1, LocalTime.of(9, 30)),
                    new Plan("anna@quickcut.test", 3, LocalTime.of(11, 0)),
                    new Plan("jonas@quickcut.test", 2, LocalTime.of(12, 15)),
                    new Plan("sara@quickcut.test", 1, LocalTime.of(14, 0)),
                    new Plan("lukas@quickcut.test", 3, LocalTime.of(16, 30))),
            List.of(new Plan("sara@quickcut.test", 4, LocalTime.of(10, 0)),
                    new Plan("jonas@quickcut.test", 1, LocalTime.of(11, 30)),
                    new Plan("anna@quickcut.test", 2, LocalTime.of(13, 0))),
            List.of(new Plan("jonas@quickcut.test", 3, LocalTime.of(9, 0)),
                    new Plan("lukas@quickcut.test", 2, LocalTime.of(10, 45)),
                    new Plan("sara@quickcut.test", 1, LocalTime.of(15, 15)),
                    new Plan("anna@quickcut.test", 4, LocalTime.of(17, 0))));

    private final UserRepository users;
    private final BookingRepository bookings;
    private final BookingService bookingService;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public SampleBookingsSeeder(UserRepository users, BookingRepository bookings, BookingService bookingService,
                                PasswordEncoder passwordEncoder, Clock clock) {
        this.users = users;
        this.bookings = bookings;
        this.bookingService = bookingService;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        LocalDate today = LocalDate.now(clock);
        if (!bookings.findActiveBetween(today.atStartOfDay(), today.plusDays(7).atStartOfDay()).isEmpty()) {
            return; // the week already has bookings
        }
        sampleCustomer("lukas@quickcut.test", "Lukas Schmidt");
        sampleCustomer("sara@quickcut.test", "Sara Yilmaz");
        sampleCustomer("jonas@quickcut.test", "Jonas Weber");

        int made = 0;
        for (int day = 0; day < 7; day++) {
            LocalDate date = today.plusDays(day);
            for (Plan plan : DAY_PLANS.get(day % DAY_PLANS.size())) {
                User customer = users.findByEmailIgnoreCase(plan.email()).orElse(null);
                if (customer == null) {
                    continue;
                }
                try {
                    bookingService.book(customer.getId(), plan.serviceId(), LocalDateTime.of(date, plan.start()));
                    made++;
                } catch (RuntimeException notPossible) {
                    // closed that day, outside opening hours or already in the past: skip it
                }
            }
        }
        log.info("Sample bookings created for the coming week: {}", made);
    }

    private void sampleCustomer(String email, String name) {
        if (users.findByEmailIgnoreCase(email).isEmpty()) {
            users.save(new User(email, passwordEncoder.encode(email.substring(0, email.indexOf('@')) + "12345"),
                    name, Role.CUSTOMER, LocalDateTime.now(clock)));
        }
    }
}
