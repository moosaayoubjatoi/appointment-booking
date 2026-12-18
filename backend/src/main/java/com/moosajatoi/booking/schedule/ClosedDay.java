package com.moosajatoi.booking.schedule;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A single day the business is closed, e.g. a public holiday. */
@Entity
@Table(name = "closed_days")
public class ClosedDay {

    @Id
    @Column(name = "closed_date")
    private LocalDate day;

    @Column(name = "reason")
    private String reason;

    protected ClosedDay() {
        // for JPA
    }

    public ClosedDay(LocalDate day, String reason) {
        this.day = day;
        this.reason = reason;
    }

    public LocalDate getDay() { return day; }
    public String getReason() { return reason; }
}
