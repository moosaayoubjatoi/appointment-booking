package com.moosajatoi.booking.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * The app asks this Clock for "now" instead of calling LocalDateTime.now() directly.
 * Tests replace it with a fixed clock, so time-based rules (no booking in the past,
 * cancel until 2 hours before) can be tested on a known date.
 */
@Configuration
public class ClockConfig {

    @Bean
    Clock clock(BookingRules rules) {
        return Clock.system(rules.zone());
    }
}
