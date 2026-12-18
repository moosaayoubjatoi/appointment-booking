package com.moosajatoi.booking.common;

/** The request is valid but clashes with the current state, e.g. the slot was just taken (HTTP 409). */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
