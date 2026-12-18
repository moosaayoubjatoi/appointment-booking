package com.moosajatoi.booking.common;

/** Something the request points to does not exist (HTTP 404). */
public class NotFoundException extends RuntimeException {
    public NotFoundException(String message) {
        super(message);
    }
}
