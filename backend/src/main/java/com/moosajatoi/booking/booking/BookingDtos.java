package com.moosajatoi.booking.booking;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.constraints.NotNull;

public final class BookingDtos {

    private BookingDtos() {
    }

    public record BookingRequest(@NotNull Long serviceId, @NotNull LocalDateTime start) {
    }

    public record SlotsView(LocalDate date, long serviceId, int durationMinutes, List<LocalDateTime> starts) {
    }

    /** One booking as the frontend shows it. customerName/Email are filled only for the admin view. */
    public record BookingView(Long id, String serviceName, int durationMinutes, BigDecimal price,
                              LocalDateTime start, LocalDateTime end, BookingStatus status,
                              boolean cancellable, String customerName, String customerEmail) {
    }
}
