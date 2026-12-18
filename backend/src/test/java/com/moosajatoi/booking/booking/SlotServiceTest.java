package com.moosajatoi.booking.booking;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.moosajatoi.booking.TestClockConfig;
import com.moosajatoi.booking.TestData;
import com.moosajatoi.booking.schedule.ScheduleDtos.ClosedDayRequest;
import com.moosajatoi.booking.schedule.ScheduleService;

/** Starting opening hours (from the migration): Mon-Fri 09:00-18:00, Sat 10:00-14:00, Sunday closed. */
@SpringBootTest
@Import(TestClockConfig.class)
class SlotServiceTest {

    static final LocalDate MONDAY = LocalDate.of(2026, 12, 21);
    static final long HAIRCUT = 1;      // 30 min
    static final long BEARD = 2;        // 15 min

    @Autowired SlotService slots;
    @Autowired BookingService bookingService;
    @Autowired ScheduleService schedule;
    @Autowired TestData data;

    @BeforeEach
    void reset() {
        data.reset();
    }

    private static List<LocalTime> times(List<LocalDateTime> starts) {
        return starts.stream().map(LocalDateTime::toLocalTime).toList();
    }

    @Test
    void openDayHasSlotsEvery15MinutesUntilTheServiceStillFitsBeforeClosing() {
        List<LocalTime> t = times(slots.freeStarts(MONDAY, 30));

        assertThat(t.getFirst()).isEqualTo(LocalTime.of(9, 0));
        assertThat(t.getLast()).isEqualTo(LocalTime.of(17, 30)); // 17:30 + 30 min = 18:00 closing
        assertThat(t).hasSize(35);
    }

    @Test
    void bookingBlocksEveryOverlappingSlotButNotTheNeighbours() {
        bookingService.book(data.customer("anna").getId(), HAIRCUT, MONDAY.atTime(10, 0)); // 10:00-10:30

        List<LocalTime> t = times(slots.freeStarts(MONDAY, 45));

        assertThat(t).contains(LocalTime.of(9, 15));       // 09:15-10:00 ends exactly when the booking starts
        assertThat(t).doesNotContain(LocalTime.of(9, 30),  // 09:30-10:15 overlaps
                LocalTime.of(10, 0), LocalTime.of(10, 15));
        assertThat(t).contains(LocalTime.of(10, 30));      // starts exactly when the booking ends
    }

    @Test
    void cancelledBookingFreesItsTimeAgain() {
        var booked = bookingService.book(data.customer("ben").getId(), BEARD, MONDAY.atTime(11, 0));
        bookingService.cancel(booked.id(), 0, true);

        assertThat(times(slots.freeStarts(MONDAY, 15))).contains(LocalTime.of(11, 0));
    }

    @Test
    void noSlotsOnSundayOrOnAClosedDay() {
        assertThat(slots.freeStarts(LocalDate.of(2026, 12, 20), 30)).isEmpty(); // Sunday
        schedule.addClosedDay(new ClosedDayRequest(MONDAY, "Holiday"));
        assertThat(slots.freeStarts(MONDAY, 30)).isEmpty();
    }

    @Test
    void todayOnlyShowsTimesAfterNowAndPastOrFarDaysShowNothing() {
        // now = Friday 18.12.2026 12:05
        assertThat(times(slots.freeStarts(TestClockConfig.NOW.toLocalDate(), 30)).getFirst())
                .isEqualTo(LocalTime.of(12, 15));
        assertThat(slots.freeStarts(LocalDate.of(2026, 12, 17), 30)).isEmpty();
        assertThat(slots.freeStarts(TestClockConfig.NOW.toLocalDate().plusDays(61), 30)).isEmpty();
    }
}
