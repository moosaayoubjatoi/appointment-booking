package com.moosajatoi.booking.booking;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.moosajatoi.booking.auth.CurrentUser;
import com.moosajatoi.booking.booking.BookingDtos.BookingRequest;
import com.moosajatoi.booking.booking.BookingDtos.Busy;
import com.moosajatoi.booking.booking.BookingDtos.BookingView;
import com.moosajatoi.booking.booking.BookingDtos.SlotsView;
import com.moosajatoi.booking.catalog.CatalogService;
import com.moosajatoi.booking.catalog.ServiceOffering;
import com.moosajatoi.booking.schedule.OpeningHours;

import jakarta.validation.Valid;

@RestController
public class BookingController {

    private final BookingService bookings;
    private final SlotService slots;
    private final CatalogService catalog;

    public BookingController(BookingService bookings, SlotService slots, CatalogService catalog) {
        this.bookings = bookings;
        this.slots = slots;
        this.catalog = catalog;
    }

    /** Public: the day for the time picker (hours, busy ranges, free starts), e.g. GET /api/slots?serviceId=1&date=2026-12-21 */
    @GetMapping("/api/slots")
    public SlotsView freeSlots(@RequestParam long serviceId,
                               @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        ServiceOffering s = catalog.getActive(serviceId);
        Optional<OpeningHours> hours = slots.hoursOn(date);
        List<Busy> busy = slots.busyOn(date).stream().map(b -> new Busy(b.getStartTime(), b.getEndTime())).toList();
        return new SlotsView(date, serviceId, s.getDurationMinutes(),
                hours.map(OpeningHours::getOpenTime).orElse(null), hours.map(OpeningHours::getCloseTime).orElse(null),
                busy, slots.freeStarts(date, s.getDurationMinutes()));
    }

    @PostMapping("/api/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingView book(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BookingRequest req) {
        return bookings.book(CurrentUser.id(jwt), req.serviceId(), req.start());
    }

    @GetMapping("/api/bookings/mine")
    public List<BookingView> mine(@AuthenticationPrincipal Jwt jwt) {
        return bookings.mine(CurrentUser.id(jwt));
    }

    @PostMapping("/api/bookings/{id}/cancel")
    public BookingView cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable long id) {
        return bookings.cancel(id, CurrentUser.id(jwt), CurrentUser.isAdmin(jwt));
    }

    /** Admin: all bookings of one day. */
    @GetMapping("/api/admin/bookings")
    public List<BookingView> day(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return bookings.day(date);
    }
}
