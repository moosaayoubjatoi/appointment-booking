package com.moosajatoi.booking;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/**
 * Tests run on a fixed "now": Friday 18 December 2026, 12:05 in Berlin.
 * That makes time rules testable: Monday 21 December is in the future, the morning of the 18th is in the past.
 */
@TestConfiguration
public class TestClockConfig {

    public static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 18, 12, 5);

    @Bean
    @Primary
    Clock fixedClock() {
        ZoneId berlin = ZoneId.of("Europe/Berlin");
        return Clock.fixed(NOW.atZone(berlin).toInstant(), berlin);
    }
}
