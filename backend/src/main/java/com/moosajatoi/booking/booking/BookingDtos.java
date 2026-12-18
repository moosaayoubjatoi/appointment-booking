package com.moosajatoi.booking.booking;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import jakarta.validation.constraints.NotNull;

public final class BookingDtos {

    private BookingDtos() {
    }

    public record BookingRequest(@NotNull Long serviceId, @NotNull LocalDateTime start) {
    }

    /**
     * Everything the day strip needs: opening and closing time (null = closed), the blocked
     * time ranges (times only, never who booked them) and the free start times for the service.
     */
    public record SlotsView(LocalDate date, long serviceId, int durationMinutes, LocalTime open, LocalTime close,
                            List<Busy> busy, List<LocalDateTime> starts) {
    }

    public record Busy(LocalDateTime start, LocalDateTime end) {
    }

    /** One booking as the frontend shows it. customerName/Email are filled only for the admin view. */
    public record BookingView(Long id, String serviceName, int durationMinutes, BigDecimal price,
                              LocalDateTime start, LocalDateTime end, BookingStatus status,
                              boolean cancellable, String customerName, String customerEmail) {
    }
}
