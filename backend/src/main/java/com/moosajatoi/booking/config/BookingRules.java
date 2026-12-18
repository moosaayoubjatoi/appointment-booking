package com.moosajatoi.booking.config;

import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** The business rules from application.properties, in one object. */
@Component
public class BookingRules {

    private final ZoneId zone;
    private final int slotStepMinutes;
    private final int maxDaysAhead;
    private final int cancelHoursBefore;

    public BookingRules(@Value("${app.time-zone}") String zone,
                        @Value("${app.booking.slot-step-minutes}") int slotStepMinutes,
                        @Value("${app.booking.max-days-ahead}") int maxDaysAhead,
                        @Value("${app.booking.cancel-hours-before}") int cancelHoursBefore) {
        this.zone = ZoneId.of(zone);
        this.slotStepMinutes = slotStepMinutes;
        this.maxDaysAhead = maxDaysAhead;
        this.cancelHoursBefore = cancelHoursBefore;
    }

    public ZoneId zone() { return zone; }
    public int slotStepMinutes() { return slotStepMinutes; }
    public int maxDaysAhead() { return maxDaysAhead; }
    public int cancelHoursBefore() { return cancelHoursBefore; }
}
