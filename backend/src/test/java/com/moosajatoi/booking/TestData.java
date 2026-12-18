package com.moosajatoi.booking;

import java.time.LocalDateTime;

import org.springframework.stereotype.Component;

import com.moosajatoi.booking.auth.Role;
import com.moosajatoi.booking.auth.User;
import com.moosajatoi.booking.auth.UserRepository;
import com.moosajatoi.booking.booking.BookingRepository;
import com.moosajatoi.booking.schedule.ClosedDayRepository;

/** Small helpers to reset and create data between tests. */
@Component
public class TestData {

    private final UserRepository users;
    private final BookingRepository bookings;
    private final ClosedDayRepository closedDays;

    public TestData(UserRepository users, BookingRepository bookings, ClosedDayRepository closedDays) {
        this.users = users;
        this.bookings = bookings;
        this.closedDays = closedDays;
    }

    public void reset() {
        bookings.deleteAll();
        closedDays.deleteAll();
        users.findAll().stream().filter(u -> u.getEmail().endsWith("@test.local")).forEach(users::delete);
    }

    public User customer(String name) {
        return users.save(new User(name + "@test.local", "x", name, Role.CUSTOMER, LocalDateTime.now()));
    }
}
