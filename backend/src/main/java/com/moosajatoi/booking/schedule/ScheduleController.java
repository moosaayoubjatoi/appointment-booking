package com.moosajatoi.booking.schedule;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.moosajatoi.booking.schedule.ScheduleDtos.ClosedDayRequest;
import com.moosajatoi.booking.schedule.ScheduleDtos.ClosedDayView;
import com.moosajatoi.booking.schedule.ScheduleDtos.WeekHours;

import jakarta.validation.Valid;

/** Admin only (all paths are under /api/admin). */
@RestController
@RequestMapping("/api/admin")
public class ScheduleController {

    private final ScheduleService schedule;

    public ScheduleController(ScheduleService schedule) {
        this.schedule = schedule;
    }

    @GetMapping("/opening-hours")
    public WeekHours week() {
        return schedule.week();
    }

    @PutMapping("/opening-hours")
    public WeekHours saveWeek(@Valid @RequestBody WeekHours week) {
        return schedule.saveWeek(week);
    }

    @GetMapping("/closed-days")
    public List<ClosedDayView> closedDays() {
        return schedule.upcomingClosedDays();
    }

    @PostMapping("/closed-days")
    @ResponseStatus(HttpStatus.CREATED)
    public ClosedDayView addClosedDay(@Valid @RequestBody ClosedDayRequest req) {
        return schedule.addClosedDay(req);
    }

    @DeleteMapping("/closed-days/{day}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeClosedDay(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate day) {
        schedule.removeClosedDay(day);
    }
}
