package com.moosajatoi.booking.common;

/** The request breaks a business rule, e.g. booking in the past (HTTP 400). */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
