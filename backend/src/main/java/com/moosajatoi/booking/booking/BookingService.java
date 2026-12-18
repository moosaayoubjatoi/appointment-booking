package com.moosajatoi.booking.booking;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.moosajatoi.booking.auth.User;
import com.moosajatoi.booking.auth.UserRepository;
import com.moosajatoi.booking.booking.BookingDtos.BookingView;
import com.moosajatoi.booking.catalog.CatalogService;
import com.moosajatoi.booking.catalog.ServiceOffering;
import com.moosajatoi.booking.common.BadRequestException;
import com.moosajatoi.booking.common.ConflictException;
import com.moosajatoi.booking.common.NotFoundException;
import com.moosajatoi.booking.config.BookingRules;

@Service
public class BookingService {

    private final BookingRepository bookings;
    private final BookingLockRepository lock;
    private final SlotService slots;
    private final CatalogService catalog;
    private final UserRepository users;
    private final BookingRules rules;
    private final Clock clock;

    public BookingService(BookingRepository bookings, BookingLockRepository lock, SlotService slots,
                          CatalogService catalog, UserRepository users, BookingRules rules, Clock clock) {
        this.bookings = bookings;
        this.lock = lock;
        this.slots = slots;
        this.catalog = catalog;
        this.users = users;
        this.rules = rules;
        this.clock = clock;
    }

    /**
     * Books a slot. Double booking is prevented in three steps inside ONE transaction:
     * 1. lock the booking_lock row (a second booking request waits here),
     * 2. check the slot again against the database (the page the customer saw may be old),
     * 3. save. The lock is released at commit, then the waiting request runs its check and sees the new booking.
     */
    @Transactional
    public BookingView book(long customerId, long serviceId, LocalDateTime start) {
        lock.acquire();
        ServiceOffering service = catalog.getActive(serviceId);
        LocalDate date = start.toLocalDate();
        int minutes = service.getDurationMinutes();

        if (!slots.possibleStarts(date, minutes).contains(start)) {
            throw new BadRequestException("This time cannot be booked (closed, in the past or not on the 15-minute grid).");
        }
        if (!slots.freeStarts(date, minutes).contains(start)) {
            throw new ConflictException("Sorry, this time was just booked by someone else. Please pick another time.");
        }
        User customer = users.getReferenceById(customerId);
        Booking saved = bookings.save(new Booking(customer, service, start, LocalDateTime.now(clock)));
        return view(saved, false);
    }

    /**
     * Customers cancel their own bookings until 2 hours before the start; the admin can cancel any booking.
     * Someone else's booking answers 404, so customers cannot find out which booking ids exist.
     */
    @Transactional
    public BookingView cancel(long bookingId, long userId, boolean admin) {
        Booking b = bookings.findById(bookingId)
                .filter(x -> admin || x.getCustomer().getId() == userId)
                .orElseThrow(() -> new NotFoundException("Booking not found."));
        if (b.getStatus() == BookingStatus.CANCELLED) {
            throw new ConflictException("This booking is already cancelled.");
        }
        if (!admin && !customerMayCancel(b)) {
            throw new BadRequestException("Bookings can be cancelled online until "
                    + rules.cancelHoursBefore() + " hours before the start. Please call the shop.");
        }
        b.cancel();
        return view(b, admin);
    }

    @Transactional(readOnly = true)
    public List<BookingView> mine(long customerId) {
        return bookings.findByCustomer(customerId).stream().map(b -> view(b, false)).toList();
    }

    @Transactional(readOnly = true)
    public List<BookingView> day(LocalDate date) {
        return bookings.findDayWithDetails(date.atStartOfDay(), date.plusDays(1).atStartOfDay()).stream()
                .map(b -> view(b, true)).toList();
    }

    private boolean customerMayCancel(Booking b) {
        return b.getStatus() == BookingStatus.BOOKED
                && LocalDateTime.now(clock).plusHours(rules.cancelHoursBefore()).isBefore(b.getStartTime());
    }

    private BookingView view(Booking b, boolean forAdmin) {
        ServiceOffering s = b.getService();
        boolean cancellable = forAdmin
                ? b.getStatus() == BookingStatus.BOOKED && b.getStartTime().isAfter(LocalDateTime.now(clock))
                : customerMayCancel(b);
        return new BookingView(b.getId(), s.getName(), s.getDurationMinutes(), s.getPrice(),
                b.getStartTime(), b.getEndTime(), b.getStatus(), cancellable,
                forAdmin ? b.getCustomer().getFullName() : null,
                forAdmin ? b.getCustomer().getEmail() : null);
    }
}
