package com.moosajatoi.booking.catalog;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Something a customer can book, e.g. "Haircut", 30 minutes, 25.00 EUR. (Named "offering" because "Service" means a Spring class.) */
@Entity
@Table(name = "services")
public class ServiceOffering {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(nullable = false, precision = 8, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private boolean active;

    protected ServiceOffering() {
        // for JPA
    }

    public ServiceOffering(String name, int durationMinutes, BigDecimal price, boolean active) {
        update(name, durationMinutes, price, active);
    }

    public final void update(String name, int durationMinutes, BigDecimal price, boolean active) {
        this.name = name;
        this.durationMinutes = durationMinutes;
        this.price = price;
        this.active = active;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public int getDurationMinutes() { return durationMinutes; }
    public BigDecimal getPrice() { return price; }
    public boolean isActive() { return active; }
}
