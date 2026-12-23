# Local Bus Schedule Planner (Project 25)

***Note: Switch to `assign1` for Assignment 1 (client-side), `assign2` for Assignment 2 (PHP/SQLite), or `assign3` (current) for Assignment 3 (MERN).***

A full-stack inter-city bus schedule planner built with **MongoDB Atlas, Express, React (Vite), and Node.js**. Log in with `HttpOnly` JWT cookies, search upcoming departures with live seat availability, book up to 5 active trips, edit or cancel bookings, and manage routes from an admin-only view.

**Course:** Web Engineering (5th Semester)  
**Project Number:** 25  
**Author:** Armaghan Mahmood Shams  
**Tech Stack:** MongoDB Atlas + Mongoose, Express, React (Vite), Node.js, `bcryptjs`, `jsonwebtoken`, `zod` 
**URL:** https://local-bus-schedule-planner.onrender.com/ 

> Independent student project for educational purposes. Not affiliated with Faisal Movers. All routes, times, and fares are sample data.

---

## What's New in Assignment 3

Assignment 3 migrates the Assignment 2 PHP/SQLite application to a full **MERN** stack while preserving all carry-forward booking rules and adding minimal, targeted enhancements:

1. **MERN Architecture & Validation:** Replaced PHP/PDO/SQLite with **Express + Mongoose (MongoDB Atlas)** on the backend (`backend/`) and **React 19 + Vite + React Router** on the frontend (`frontend/`). All request bodies and query parameters are validated server-side with `zod`, with centralized error mapping (`422`, `409`, `404`, `403`, `401`, `400`).
2. **Stateless `HttpOnly` JWT Cookie Auth:** Replaced PHP sessions with signed JWTs stored in `HttpOnly`, `SameSite=Lax` cookies (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`) and `bcryptjs` password hashing.
3. **Role-Aware Access Control (`user` | `admin`):**
   - Standard `user` accounts (`test`, `bob`, `carol`, `dave`, `erin`, `frank`, `grace`) can search trips, browse the timetable, and manage their own bookings.
   - The `admin` account additionally unlocks the **Admin** view (`/admin`) and admin-only endpoints (`POST /api/trips`, `DELETE /api/trips/:id`, `GET /api/admin/summary`). Non-admins calling admin routes receive `403 Forbidden`.
4. **Live Seat Capacity (`remainingSeats`):** Each trip stores a `capacity` (default `40`). Trip queries aggregate `Booking` seat sums to compute `bookedSeats` and `remainingSeats` in real time, displaying `Sold Out` when `0` and rejecting over-capacity bookings/edits with `409`.
5. **Admin Route Summary & KPI View:** Read-only summary table and KPI cards on `/admin` showing total trips, booked seats, overall occupancy %, per-route occupancy, and estimated fare revenue.
6. **UI & Animation Refresh:** Frosted-glass login card over the route map with the 3-bus convoy animation, sticky glassmorphic navbar with active booking count badge, card rise/hover transitions, and `localStorage`-persisted trip sorting.

---

## Screenshots

> Add your captured screenshots to `screenshots/` using the filenames below:

| Login & Convoy Animation | Search & Seat Availability |
| :---: | :---: |
| ![Login](screenshots/a3-login.png) | ![Search Results](screenshots/a3-search-results.png) |

| My Bookings (`X / 5`) | Admin Dashboard & Summary |
| :---: | :---: |
| ![My Bookings](screenshots/a3-my-bookings.png) | ![Admin Summary](screenshots/a3-admin-summary.png) |

| Empty / Error & Mobile View | Automated Tests Passing |
| :---: | :---: |
| ![States and Mobile](screenshots/a3-states-mobile.png) | ![Tests Pass](screenshots/a3-tests-pass.png) |

| MongoDB Atlas Collections (`users`, `trips`, `bookings`) |
| :---: |
| ![MongoDB Atlas](screenshots/a3-mongodb-atlas.png) |

---

## Assigned Idea & Rules

**Idea:** Local Bus Schedule Planner (Project 25)

**Carry-Forward & Assignment 3 Rules:**
- **Authentication required:** Unauthenticated API calls return `401`.
- **Seat bounds:** `1` to `4` seats per booking (`422` on invalid input).
- **Active booking cap:** At most `5` active (upcoming) bookings per user (`409` on the 6th).
- **No duplicate bus booking:** Same user cannot book the same trip twice (`409` + unique compound index `{ userId: 1, tripId: 1 }`).
- **Departure lock:** Departed trips cannot be booked or edited (`409`), and do not appear in active **My Bookings**.
- **Ownership check:** Users can only view, edit, or cancel their own bookings (`404` for other users' IDs).
- **Role-aware access (`user` | `admin`):** Non-admins calling admin endpoints receive `403`.
- **Live seat capacity:** Each trip tracks `capacity` (default `40`) and computes `remainingSeats` from booked seats; overbooking returns `409`.
- **Sort persistence:** Trip sort preference (`departure`, `fare`, `duration`) persists in `localStorage`.

---

## SQLite (Assignment 2) → MongoDB (Assignment 3) Mapping

| PHP / SQLite Table | MongoDB Collection | Key Fields & Notes |
| :--- | :--- | :--- |
| `users` (`id`, `username`, `password_hash`) | `users` | `username` (unique, lowercase), `passwordHash` (`select: false`), `role` (`"user" \| "admin"`) |
| `trips` (`id`, `code`, `origin`, `destination`, `departure_time`, `fare`, `bus_type`, `duration_mins`) | `trips` | `code` (unique), `origin`, `destination`, `departureAt` (`Date`, indexed), `durationMins`, `fare`, `busType`, `capacity` |
| `bookings` (`id`, `user_id`, `trip_id`, `passenger_name`, `seats`, `created_at`) | `bookings` | `userId` (ref `User`), `tripId` (ref `Trip`), `passengerName`, `seats` (`1..4`), unique index `{ userId: 1, tripId: 1 }` |

---

## Setup & Run Locally

### 1. Backend (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set your MongoDB Atlas connection string (`MONGO_URI`) and a strong `JWT_SECRET`.

Seed the database (7 demo users + 1 admin + 20 relative-date trips: 3 departed, 17 upcoming) and start the API server:

```bash
npm run seed
npm run dev
```

The API listens on `http://localhost:4000`.

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:4000`.

### 3. Run Verification Tests

```bash
cd backend
npm test
```

Tests in `backend/tests/api.test.js` run against an in-memory MongoDB instance (`mongodb-memory-server`) and verify all 8 assignment rules:

| # | Test Case | Expected Status |
| :---: | :--- | :---: |
| 1 | Unauthenticated `GET /api/trips` and `GET /api/bookings` | `401` |
| 2 | `POST /api/bookings` with `seats > 4` or empty `passengerName` | `422` |
| 3 | Duplicate `POST /api/bookings` for same user + trip | `409` |
| 4 | 6th distinct upcoming booking for same user | `409` |
| 5 | Booking or `PUT` on a departed trip | `409` |
| 6 | User B attempting `PUT` or `DELETE` on User A's booking | `404` |
| 7 | Standard `user` calling `POST /api/trips` or `GET /api/admin/summary` (`200`/`201` for `admin`) | `403` |
| 8 | Booking more seats than `remainingSeats` | `409` |


---

## Demo Accounts

| Username | Password | Role |
| :--- | :--- | :--- |
| `test` | `test123` | `user` |
| `bob` | `bob123` | `user` |
| `carol` | `carol123` | `user` |
| `dave` | `dave123` | `user` |
| `erin` | `erin123` | `user` |
| `frank` | `frank123` | `user` |
| `grace` | `grace123` | `user` |
| `admin` | `admin123` | `admin` |

---

## REST API Endpoints

| Method & Path | Access | Status Codes | Purpose |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/register` | Public | `201`, `409`, `422`, `429` | Register a new `user` account |
| `POST /api/auth/login` | Public | `200`, `401`, `422`, `429` | Sign in and set `HttpOnly` JWT cookie |
| `POST /api/auth/logout` | Public | `200` | Clear auth cookie |
| `GET /api/auth/me` | Auth | `200`, `401` | Return current authenticated user |
| `GET /api/trips` | Auth | `200`, `401`, `422` | Search/sort upcoming trips (`origin`, `destination`, `date`, `timeWindow`, `q`, `busType`, `sort`) with `remainingSeats` and `fareNote` |
| `GET /api/trips/meta/cities` | Auth | `200`, `401` | Distinct origin/destination cities |
| `GET /api/saved-trips` | Auth | `200`, `401` | List current user's bookmarked/saved trips |
| `POST /api/saved-trips/:tripId` | Auth | `201`, `401`, `404` | Save/bookmark a trip |
| `DELETE /api/saved-trips/:tripId` | Auth | `200`, `401` | Remove a trip from saved trips |
| `GET /api/disruptions` | Auth | `200`, `401` | List active service disruption notices (admins can pass `?all=true`) |
| `POST /api/disruptions` | Admin | `201`, `401`, `403`, `422` | Publish a service disruption notice |
| `PATCH /api/disruptions/:id` | Admin | `200`, `401`, `403`, `404`, `422` | Resolve, reopen, or update a disruption notice |
| `DELETE /api/disruptions/:id` | Admin | `200`, `401`, `403`, `404` | Delete a disruption notice |
| `POST /api/trips` | Admin | `201`, `401`, `403`, `409`, `422` | Create a new trip |
| `DELETE /api/trips/:id` | Admin | `200`, `401`, `403`, `404` | Delete a trip and its bookings |
| `GET /api/admin/summary` | Admin | `200`, `401`, `403` | Route occupancy % & estimated revenue table |
| `GET /api/trips/:id/manifest` | Admin | `200`, `400`, `401`, `403`, `404` | List passengers, seat counts, and available ticket codes for a trip |
| `GET /api/audit` | Admin | `200`, `401`, `403` | Read the 15 latest booking events, trip deletions, and conflicts |
| `GET /api/bookings` | Auth | `200`, `401` | List current user's active bookings |
| `POST /api/bookings` | Auth | `201`, `401`, `404`, `409`, `422` | Book `1..4` seats on an upcoming trip |
| `PUT /api/bookings/:id` | Auth | `200`, `401`, `404`, `409`, `422` | Update passenger name or seats |
| `DELETE /api/bookings/:id` | Auth | `200`, `401`, `404` | Cancel own booking |

The API returns `429` with `Retry-After` after 240 requests per minute from an IP. Sign-in and registration have separate 15-minute limits of 30 failed sign-ins and 10 registration attempts. The limits are tracked per running server process.

---

## Core Web Engineering Concepts

- **Data Parsing:** `backend/src/data/sample-dataset.json` supplies the sample schedule, fare notes, and disruption notices. `backend/src/utils/datasetParser.js` (`parseSampleDataset`) reads, validates (via `zod`), normalizes relative `dayOffset` + `HH:MM` departure times into `Date` objects, and isolates malformed rows without crashing imports.
- **Search / Filter API:** `GET /api/trips` supports multi-criteria filtering (`origin`, `destination`, `date`, `timeWindow` for morning/afternoon/evening/night, keyword `q`, `busType`) and sorting (`departure`, `fare`, `duration`).
- **HTTP:** RESTful endpoints with semantic methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), explicit status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`), `HttpOnly` JWT cookies, `helmet` security headers, and `RateLimit` / `Retry-After` headers.
- **Persistence:** MongoDB + Mongoose models (`User`, `Trip`, `Booking`, `SavedTrip`, `Disruption`, `AuditLog`) persist accounts, schedules, seat reservations, bookmarked trips, and disruption notices; `localStorage` persists the user's preferred trip sort order across sessions.
- **Asynchronous UI:** React pages (`SearchPage`, `SavedTripsPage`, `TimetablePage`, `MyBookingsPage`, `AdminPage`) use `fetch` (`apiRequest`), loading/error states, optimistic/async save toggles, and a request-sequence guard (`latestTripRequest`) to prevent stale search responses from overwriting newer filters.

## Limitations & Known Constraints

- **Supplied Sample Dataset (No Live Telemetry):** Routes, departure times, fares, and service disruption notices come from a supplied sample JSON dataset (`backend/src/data/sample-dataset.json`) and admin edits rather than a live GTFS/GPS bus feed.
- **Local Timezone Assumption:** Seeded `HH:MM` departure times are resolved relative to the server's local timezone (`resolveRelativeDate`).
- **In-Memory Rate Limiting:** `express-rate-limit` counters are stored per running Node.js process rather than in a distributed store like Redis.
- **No Payment Gateway:** Fares and fare notes are informational; bookings reserve seats without processing real financial transactions.
- **Authentication Scope:** All schedule and disruption endpoints require an authenticated session (`401` when signed out), matching the course's authenticated-planner specification.

---

## Deployment (Render)

> **Live URL:** `http://local-bus-schedule-planner.onrender.com` 

The root [Dockerfile](Dockerfile) builds the React (`frontend/`) bundle and serves it from the Express (`backend/`) server as a **single Render Web Service** (same-origin `HttpOnly` cookies, no separate frontend rewrite rules needed):


## Visual Assets & AI Disclosure

- Reused visual assets (`bus.png`, `map.jpeg`, `location.png`, `location_prem.png`) are stored in `frontend/public/img/` from the earlier assignment assets.
- AI coding assistance was used to scaffold and verify the MERN implementation; all business rules, schemas, and API tests were reviewed and verified locally.
- AI coding assistance was also used for the search filters, admin dashboard, audit feed, API hardening, and page transitions.

## Ticketing and passenger flow (Hamza)

- Each booking gets a unique `ticketCode` (`FM-YYYY-XXXXXX`). Older bookings get one when first listed.
- `GET /api/tickets/:code` (owner or admin): `200`, `401`, `404`, `422`.
- My Bookings: printable e-ticket with QR code, `X / 5` meter, fare difference preview, cancel confirmation.
- Departure countdown in the last 24 hours; booking, editing and cancelling lock at departure.
- Tests: `backend/tests/ticketing.test.js`.
- QR codes are generated with the `qrcode` npm package (MIT). Built with AI assistance.
