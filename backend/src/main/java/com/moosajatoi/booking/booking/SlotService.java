package com.moosajatoi.booking.booking;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.moosajatoi.booking.config.BookingRules;
import com.moosajatoi.booking.schedule.OpeningHours;
import com.moosajatoi.booking.schedule.ScheduleService;

/**
 * Works out which start times can be booked for a service on a date.
 *
 * 1. Closed that day (no opening hours or a closed day)?  -> no slots.
 * 2. Walk from opening time in 15-minute steps; a slot fits if start + duration <= closing time.
 * 3. Drop slots that start in the past or more than 60 days ahead.
 * 4. Drop slots that overlap an active booking (start < other end AND end > other start).
 *
 * The business has one chair (one resource), so any overlap means "taken".
 */
@Service
public class SlotService {

    private final ScheduleService schedule;
    private final BookingRepository bookings;
    private final BookingRules rules;
    private final Clock clock;

    public SlotService(ScheduleService schedule, BookingRepository bookings, BookingRules rules, Clock clock) {
        this.schedule = schedule;
        this.bookings = bookings;
        this.rules = rules;
        this.clock = clock;
    }

    /** Steps 1-3: times allowed by the opening hours and the time window, ignoring other bookings. */
    @Transactional(readOnly = true)
    public List<LocalDateTime> possibleStarts(LocalDate date, int durationMinutes) {
        LocalDateTime now = LocalDateTime.now(clock);
        if (date.isBefore(now.toLocalDate()) || date.isAfter(now.toLocalDate().plusDays(rules.maxDaysAhead()))) {
            return List.of();
        }
        Optional<OpeningHours> hours = schedule.hoursOn(date);
        if (hours.isEmpty()) {
            return List.of();
        }
        LocalDateTime close = date.atTime(hours.get().getCloseTime());
        List<LocalDateTime> starts = new ArrayList<>();
        for (LocalDateTime start = date.atTime(hours.get().getOpenTime());
             !start.plusMinutes(durationMinutes).isAfter(close);
             start = start.plusMinutes(rules.slotStepMinutes())) {
            if (start.isAfter(now)) {
                starts.add(start);
            }
        }
        return starts;
    }

    /** Opening hours that apply on this date (empty = closed). */
    @Transactional(readOnly = true)
    public Optional<OpeningHours> hoursOn(LocalDate date) {
        return schedule.hoursOn(date);
    }

    /** Time ranges already taken on this date (active bookings only). */
    @Transactional(readOnly = true)
    public List<Booking> busyOn(LocalDate date) {
        return bookings.findActiveBetween(date.atStartOfDay(), date.plusDays(1).atStartOfDay());
    }

    /** Step 4 on top: only the times that no active booking blocks. */
    @Transactional(readOnly = true)
    public List<LocalDateTime> freeStarts(LocalDate date, int durationMinutes) {
        List<Booking> taken = busyOn(date);
        return possibleStarts(date, durationMinutes).stream()
                .filter(start -> taken.stream().noneMatch(b -> b.overlaps(start, start.plusMinutes(durationMinutes))))
                .toList();
    }
}
