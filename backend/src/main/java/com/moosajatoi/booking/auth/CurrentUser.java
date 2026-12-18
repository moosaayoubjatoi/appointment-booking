package com.moosajatoi.booking.auth;

import org.springframework.security.oauth2.jwt.Jwt;

/** Reads who is calling from the verified token: the token's subject is the user id. */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static long id(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }

    public static boolean isAdmin(Jwt jwt) {
        return jwt.getClaimAsStringList("roles").contains(Role.ADMIN.name());
    }
}
