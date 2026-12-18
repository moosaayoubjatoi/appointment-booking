package com.moosajatoi.booking.booking;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** The single row in table booking_lock. Locking it makes booking transactions run one after another. */
@Entity
@Table(name = "booking_lock")
public class BookingLock {

    @Id
    private Integer id;

    protected BookingLock() {
        // for JPA
    }

    public Integer getId() { return id; }
}
