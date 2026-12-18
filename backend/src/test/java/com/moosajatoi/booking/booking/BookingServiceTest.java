package com.moosajatoi.booking.booking;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import com.moosajatoi.booking.TestClockConfig;
import com.moosajatoi.booking.TestData;
import com.moosajatoi.booking.common.BadRequestException;
import com.moosajatoi.booking.common.ConflictException;
import com.moosajatoi.booking.common.NotFoundException;

@SpringBootTest
@Import(TestClockConfig.class)
class BookingServiceTest {

    static final LocalDate MONDAY = LocalDate.of(2026, 12, 21);
    static final long HAIRCUT = 1;

    @Autowired BookingService bookingService;
    @Autowired BookingRepository bookings;
    @Autowired TestData data;

    @BeforeEach
    void reset() {
        data.reset();
    }

    @Test
    void bookingStoresStartAndEndFromTheServiceDuration() {
        var view = bookingService.book(data.customer("anna").getId(), HAIRCUT, MONDAY.atTime(10, 0));

        assertThat(view.start()).isEqualTo(MONDAY.atTime(10, 0));
        assertThat(view.end()).isEqualTo(MONDAY.atTime(10, 30));
        assertThat(view.status()).isEqualTo(BookingStatus.BOOKED);
    }

    @Test
    void secondBookingOfTheSameTimeIsRejectedWithConflict() {
        bookingService.book(data.customer("anna").getId(), HAIRCUT, MONDAY.atTime(10, 0));
        long ben = data.customer("ben").getId();

        assertThatThrownBy(() -> bookingService.book(ben, HAIRCUT, MONDAY.atTime(10, 15)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void timesOutsideTheRulesAreRejected() {
        long anna = data.customer("anna").getId();

        assertThatThrownBy(() -> bookingService.book(anna, HAIRCUT, MONDAY.atTime(10, 10)))   // not on the grid
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> bookingService.book(anna, HAIRCUT, MONDAY.atTime(17, 45)))   // ends after 18:00
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> bookingService.book(anna, HAIRCUT, LocalDateTime.of(2026, 12, 18, 9, 0))) // past
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void customerCancelsOwnBookingButNotSomeoneElses() {
        long anna = data.customer("anna").getId();
        long ben = data.customer("ben").getId();
        var booked = bookingService.book(anna, HAIRCUT, MONDAY.atTime(10, 0));

        assertThatThrownBy(() -> bookingService.cancel(booked.id(), ben, false))
                .isInstanceOf(NotFoundException.class);
        assertThat(bookingService.cancel(booked.id(), anna, false).status()).isEqualTo(BookingStatus.CANCELLED);
    }

    @Test
    void customerCannotCancelLessThanTwoHoursBeforeButAdminCan() {
        long anna = data.customer("anna").getId();
        var soon = bookingService.book(anna, HAIRCUT, LocalDateTime.of(2026, 12, 18, 13, 30)); // now is 12:05

        assertThatThrownBy(() -> bookingService.cancel(soon.id(), anna, false))
                .isInstanceOf(BadRequestException.class);
        assertThat(bookingService.cancel(soon.id(), 0, true).status()).isEqualTo(BookingStatus.CANCELLED);
    }

    /**
     * The double-booking test: 8 customers try to book the same time at the same moment.
     * Exactly one must win; the other 7 get a conflict, and the database holds one booking.
     */
    @Test
    void simultaneousRequestsForTheSameSlotCreateExactlyOneBooking() throws Exception {
        int customers = 8;
        List<Long> ids = new ArrayList<>();
        for (int i = 0; i < customers; i++) {
            ids.add(data.customer("racer" + i).getId());
        }
        CountDownLatch startGun = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(customers);
        List<Future<Boolean>> results = new ArrayList<>();
        for (long id : ids) {
            Callable<Boolean> attempt = () -> {
                startGun.await();
                try {
                    bookingService.book(id, HAIRCUT, MONDAY.atTime(15, 0));
                    return true;
                } catch (ConflictException e) {
                    return false;
                }
            };
            results.add(pool.submit(attempt));
        }
        startGun.countDown();
        int won = 0;
        for (Future<Boolean> r : results) {
            if (r.get()) {
                won++;
            }
        }
        pool.shutdown();

        assertThat(won).isEqualTo(1);
        assertThat(bookings.findActiveBetween(MONDAY.atTime(15, 0), MONDAY.atTime(15, 30))).hasSize(1);
    }
}
