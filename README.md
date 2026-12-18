# QuickCut: appointment booking for a barbershop

[![CI](https://github.com/moosaayoubjatoi/appointment-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/moosaayoubjatoi/appointment-booking/actions/workflows/ci.yml)

A full-stack booking app for a small service business, here a barbershop called QuickCut. Customers book free time slots online; the owner manages services, opening hours, closed days and the day's appointments. The backend never lets two customers book the same time, even when they click at the same second.

**Stack:** Java 21 · Spring Boot 4 · Spring Security (JWT) · Spring Data JPA / Hibernate · Flyway · PostgreSQL (H2 locally) · Angular 22 · JUnit 5 · GitHub Actions

**Live demo:** [mj-quickcut.vercel.app](https://mj-quickcut.vercel.app) (log in with a sample account shown on the login page). The API runs on a free server; if it was asleep, the first request can take a minute.

## Screenshots

**Booking:** pick a service and a day; taken times are striped, your chosen time is the blue block.

![Booking page with the day strip](docs/screenshots/book-day-strip.jpg)

| My bookings | Shop owner: day schedule |
| --- | --- |
| ![A customer's upcoming bookings](docs/screenshots/my-bookings.jpg) | ![The owner's day with all appointments and expected revenue](docs/screenshots/owner-day-schedule.jpg) |

| Shop owner: price list | Light theme | Phone |
| --- | --- | --- |
| ![Editing services, durations and prices](docs/screenshots/owner-price-list.jpg) | ![Booking page in the light theme](docs/screenshots/book-light-theme.jpg) | ![Booking page on a phone](docs/screenshots/phone.jpg) |

## Features

- **Customers:** register and log in, pick a service → day → free time, confirm, see their bookings, cancel until 2 hours before.
- **Shop owner (admin):** day schedule drawn as a day strip with expected revenue, add and edit services, weekly opening hours, closed days (holidays), cancel any booking.
- **Free-slot calculation:** 15-minute grid inside the opening hours, no past times, up to 60 days ahead, no overlap with existing bookings.
- **No double booking:** each booking runs in one transaction that first locks a row (`SELECT … FOR UPDATE`), checks the slot again and then saves. A test fires 8 parallel requests at the same slot: exactly 1 wins, 7 get `409 Conflict`.
- **Security:** BCrypt password hashes, stateless JWT login (8 h), roles CUSTOMER / ADMIN, customers can only see and cancel their own bookings.
- **Clean errors:** every error is JSON in the same shape (`status`, `title`, `detail`; RFC 9457 problem details).

## Design

The look comes from the barbershop itself: barber-pole colours (blue = your action, red = taken), a wall price list, a scissors logo that is also the favicon, and a **day strip** time picker that shows the whole day with taken times striped and your chosen time as a block of the service length. Dark theme by default, light theme one click away (toggle in the header, choice remembered). Fonts are bundled with the app, not loaded from Google (GDPR).

## How it fits together

```
Angular (browser)  ──HTTP + JSON, "Authorization: Bearer <JWT>"──▶  Spring Boot REST API  ──JPA──▶  PostgreSQL
 pages, guards,                                                    controller → service →          Flyway migrations
 interceptor                                                       repository, security filter     create the tables
```

```
backend/src/main/java/com/moosajatoi/booking/
  auth/      register, login, JWT creation, users
  catalog/   services (name, duration, price)
  schedule/  opening hours, closed days
  booking/   free slots, booking, cancelling, the lock
  common/    error handling, health endpoint
  config/    security, clock, rules, start-up data
frontend/src/app/
  core/      API calls, login state, token interceptor, route guards
  pages/     book, login, register, my bookings, admin pages
```

## API

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | everyone |
| GET | `/api/services`, `/api/slots?serviceId=1&date=2026-12-21` | everyone |
| POST | `/api/bookings` · GET `/api/bookings/mine` · POST `/api/bookings/{id}/cancel` | logged in |
| GET | `/api/admin/bookings?date=…` | admin |
| GET, POST, PUT | `/api/admin/services`, `/api/admin/opening-hours`, `/api/admin/closed-days` | admin |

## Run it locally

Needs Java 21 and Node.js 22+.

```bash
# backend: http://localhost:8081 (in-memory H2 database with starting data)
cd backend
./mvnw spring-boot:run

# frontend: http://localhost:4200
cd frontend
npm install
npx ng serve
```

Sample accounts (created on first start): customer `anna@quickcut.test` / `anna12345`, shop owner `owner@quickcut.test` / `owner12345`.

## Tests

```bash
cd backend
./mvnw test     # 17 tests: slot rules, booking rules, security, the parallel double-booking test
```

GitHub Actions runs the backend tests and the frontend production build on every push. A second workflow (`keep-awake.yml`) calls the live API's health endpoint every 10 minutes so the free server does not fall asleep.

## Production

`backend/Dockerfile` builds the API; with the `prod` profile it reads `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `JWT_SECRET`, `CORS_ORIGINS`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the environment. The Angular app is a static site; the API address is set in `frontend/src/environments/environment.ts`.

## What I would add next

- Several staff members (each with their own calendar) instead of one chair
- Confirmation and reminder emails
- A PostgreSQL exclusion constraint as a second guard against overlapping bookings
- Login token in an httpOnly cookie instead of localStorage

---
Built by [Muhammad Moosa Jatoi](https://github.com/moosaayoubjatoi).
