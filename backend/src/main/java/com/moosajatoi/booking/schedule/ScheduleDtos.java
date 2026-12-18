package com.moosajatoi.booking.schedule;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ScheduleDtos {

    private ScheduleDtos() {
    }

    /** One weekday; open = false means closed that weekday. */
    public record DayHours(@Min(1) @Max(7) int dayOfWeek, boolean open, LocalTime openTime, LocalTime closeTime) {
    }

    public record WeekHours(@NotNull @Size(min = 7, max = 7) List<@Valid DayHours> days) {
    }

    public record ClosedDayView(LocalDate day, String reason) {
        static ClosedDayView of(ClosedDay d) {
            return new ClosedDayView(d.getDay(), d.getReason());
        }
    }

    public record ClosedDayRequest(@NotNull LocalDate day, @Size(max = 200) String reason) {
    }
}
