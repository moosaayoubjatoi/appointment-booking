package com.moosajatoi.booking.schedule;

import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.moosajatoi.booking.common.BadRequestException;
import com.moosajatoi.booking.common.ConflictException;
import com.moosajatoi.booking.common.NotFoundException;
import com.moosajatoi.booking.schedule.ScheduleDtos.ClosedDayRequest;
import com.moosajatoi.booking.schedule.ScheduleDtos.ClosedDayView;
import com.moosajatoi.booking.schedule.ScheduleDtos.DayHours;
import com.moosajatoi.booking.schedule.ScheduleDtos.WeekHours;

/** Opening hours per weekday and single closed days. */
@Service
public class ScheduleService {

    private final OpeningHoursRepository hours;
    private final ClosedDayRepository closedDays;
    private final Clock clock;

    public ScheduleService(OpeningHoursRepository hours, ClosedDayRepository closedDays, Clock clock) {
        this.hours = hours;
        this.closedDays = closedDays;
        this.clock = clock;
    }

    /** The opening hours that apply to this date, or empty if the business is closed that day. */
    @Transactional(readOnly = true)
    public Optional<OpeningHours> hoursOn(LocalDate date) {
        if (closedDays.existsById(date)) {
            return Optional.empty();
        }
        return hours.findById(date.getDayOfWeek().getValue());
    }

    @Transactional(readOnly = true)
    public WeekHours week() {
        Map<Integer, OpeningHours> byDay = hours.findAll().stream()
                .collect(Collectors.toMap(OpeningHours::getDayOfWeek, Function.identity()));
        return new WeekHours(IntStream.rangeClosed(1, 7).mapToObj(d -> {
            OpeningHours h = byDay.get(d);
            return h == null ? new DayHours(d, false, null, null) : new DayHours(d, true, h.getOpenTime(), h.getCloseTime());
        }).toList());
    }

    /** Replaces the whole week at once. Existing bookings are kept, even if they now fall outside the hours. */
    @Transactional
    public WeekHours saveWeek(WeekHours week) {
        Set<Integer> seen = new HashSet<>();
        for (DayHours d : week.days()) {
            if (!seen.add(d.dayOfWeek())) {
                throw new BadRequestException("Each weekday must appear once.");
            }
            if (d.open() && (d.openTime() == null || d.closeTime() == null || !d.openTime().isBefore(d.closeTime()))) {
                throw new BadRequestException("Day " + d.dayOfWeek() + ": opening time must be before closing time.");
            }
        }
        hours.deleteAllInBatch();
        week.days().stream().filter(DayHours::open)
                .forEach(d -> hours.save(new OpeningHours(d.dayOfWeek(), d.openTime(), d.closeTime())));
        return week();
    }

    @Transactional(readOnly = true)
    public List<ClosedDayView> upcomingClosedDays() {
        return closedDays.findByDayGreaterThanEqualOrderByDayAsc(LocalDate.now(clock)).stream()
                .map(ClosedDayView::of).toList();
    }

    @Transactional
    public ClosedDayView addClosedDay(ClosedDayRequest req) {
        if (closedDays.existsById(req.day())) {
            throw new ConflictException("This day is already marked as closed.");
        }
        return ClosedDayView.of(closedDays.save(new ClosedDay(req.day(), req.reason())));
    }

    @Transactional
    public void removeClosedDay(LocalDate day) {
        if (!closedDays.existsById(day)) {
            throw new NotFoundException("This day is not marked as closed.");
        }
        closedDays.deleteById(day);
    }
}
