# Local Bus Schedule Planner (Project 25)

***Note: Switch to `assign1` for Assignment 1 (client-side), `assign2` for Assignment 2 (PHP/SQLite), `assign3` for Assignment 3 (MERN base), or `main` (current) for the Final Group Project.***

A full-stack inter-city bus schedule planner built with the **MERN** stack (**MongoDB Atlas, Express, React 19 + Vite, and Node.js**). Sign in with `HttpOnly` JWT cookies, search upcoming departures by route, date, bus class, time window, and keyword, view fare notes and live service disruption notices, bookmark trips in **Saved Trips**, book up to 5 active trips with printable QR e-tickets, and manage schedules, disruptions, and passenger manifests from an admin-only dashboard.

**Course:** Web Engineering (5th Semester)  
**Project Number:** 25 — Local Bus Schedule Planner  
**Live URL (Render):** https://local-bus-schedule-planner.onrender.com/

> Independent student project for educational purposes. Not affiliated with Faisal Movers. All routes, times, fares, and disruption notices are sample data.

---

## Group Members & Work Division

| Member | Roll / ID | Branch | Assigned Modules & Responsibilities |
| :--- | :--- | :--- | :--- |
| **Armaghan Mahmood Shams** | `510059` | `project/armaghan` | Live seat-map & capacity meter, atomic concurrency booking check (`409 Conflict`) & sync toast, `Promise.all` race-condition tests, supplied sample dataset (`sample-dataset.json`) & parser (`datasetParser.js`), 75-booking seed script, Docker + Render deployment & MongoDB Atlas setup. |
| **Ahmed Rehan Tauseef** | `531185` | `project/ahmed` | Route/bus-class filter chips & `"Cheapest"` / `"Fastest"` badges, route/time-window (`morning`/`afternoon`/`evening`/`night`) & keyword search, admin occupancy bars & sold-out KPI counter, `AuditLog` recent activity feed, passenger manifest modal, `helmet` & rate-limiting hardening. |
| **Muhammad Hamza Khalid** | `501587` | `project/hamza` | Printable/PDF QR e-ticket modal (`FM-YYYY-XXXXXX` + `qrcode` + `@media print`), `GET /api/tickets/:code` verification, `X / 5` booking limit meter & departure countdown badge, inline fare-delta preview, cancel confirmation modal, **Saved Trips** bookmarking, **Fare Notes**, & **Service Disruption Notices** UI/API. |

---

## Tech Stack

- **Frontend:** React 19, Vite 6, React Router 7, `qrcode`, custom CSS with `@media print` & View Transitions
- **Backend:** Node.js (ESM), Express 4, Mongoose 8 (MongoDB Atlas), `zod` validation
- **Auth & Security:** `jsonwebtoken` (`HttpOnly`, `SameSite=Lax` JWT cookies), `bcryptjs`, `cookie-parser`, `helmet`, `express-rate-limit`
- **Testing:** Node.js built-in test runner (`node --test`) + `mongodb-memory-server`
- **Deployment:** Multi-stage `Dockerfile` serving the Vite production bundle from Express on **Render**

---

## What Was Added Beyond Assignment 3

1. **Printable / PDF E-Ticket Modal:** Unique `ticketCode` (`FM-YYYY-XXXXXX`), `GET /api/tickets/:code` verification, QR code rendering, and `@media print` CSS.
2. **Live Seat-Map / Capacity Meter:** Per-trip occupancy bar (`booked / capacity`), `"Only X left"` warning pills, and `"Sold Out"` state.
3. **Booking Limit & Cutoff Indicators:** Visual `X / 5` active-trips meter in **My Bookings** and 24-hour departure countdown / lock badge.
4. **Filter Chips & Comparison Badges:** One-click `busType` and popular route chips, plus automatic `"Cheapest"` and `"Fastest"` badges.
5. **Admin Occupancy Bars & Sold-Out Counter:** Per-route occupancy bars, Upcoming vs. Departed toggle, and Sold Out KPI card on `/admin`.
6. **Concurrency Conflict & Sync Toasts:** Atomic MongoDB seat-reservation check (`409 SEAT_CONFLICT`) with inline sync toast and live refresh.
7. **Recent Activity / Audit Strip:** `AuditLog` collection & `GET /api/audit` feed for booking creates, edits, cancellations, conflicts, and trip deletions.
8. **Inline Edit-Booking Fare Delta Preview:** Live fare difference preview when editing seat counts in **My Bookings**.
9. **Cancel Confirmation Modal:** Confirmation dialog before `DELETE /api/bookings/:id`.
10. **Admin Trip Passenger Manifest Modal:** Click any trip code in `/admin` to inspect booked passengers, seats, and ticket codes.

### Project 25 Additions (Sample Dataset & Planner Features)
- **Supplied Sample Dataset & Data Parser:** `backend/src/data/sample-dataset.json` + `backend/src/utils/datasetParser.js` (`parseSampleDataset`) with `zod` validation and malformed-row isolation.
- **Route & Time-Window Search:** Filter trips by `origin`, `destination`, `date`, `timeWindow` (`morning`, `afternoon`, `evening`, `night`), keyword `q`, `busType`, and `sort`.
- **Fare Notes:** Per-trip `fareNote` field on trips/timetables plus a **Fare Notes & Policy** guide on **Search Trips**.
- **Saved Trips:** Persistent bookmarking via `SavedTrip` (`GET/POST/DELETE /api/saved-trips`) and a dedicated **Saved Trips** page (`/saved`).
- **Service Disruption Notices:** `Disruption` model (`GET/POST/PATCH/DELETE /api/disruptions`), dismissible **Service Disruption Notices** banner, route-matched card alerts, and admin notice management.
- **Rich Seed Dataset:** `npm run seed` populates 8 demo users + 20 passenger accounts, 20 trips, 3 disruption notices, and **75 sample bookings**.

---

## Screenshots

> Add your captured final project screenshots to `screenshots/` using the filenames below:

| Login & Convoy Animation | Search, Time Filter & Disruption Notices |
| :---: | :---: |
| ![Login](screenshots/login.png) | ![Search and Disruptions](screenshots/search-disruptions.png) |

| Saved Trips & Fare Notes | My Bookings (`X / 5`) & QR E-Ticket |
| :---: | :---: |
| ![Saved Trips](screenshots/saved-trips.png) | ![My Bookings and Ticket](screenshots/my-bookings-ticket.png) |

| Admin Dashboard, Manifest & Notices | Mobile View (Search & Disruptions) |
| :---: | :---: |
| ![Admin Dashboard](screenshots/admin-dashboard.png) | ![Mobile View](screenshots/mobile-tests.png) |

---

## Business Rules & Carry-Forward Constraints

- **Authentication required:** Unauthenticated API calls return `401`.
- **Seat bounds:** `1` to `4` seats per booking (`422` on invalid input).
- **Active booking cap:** At most `5` active (upcoming) bookings per user (`409` on the 6th).
- **No duplicate bus booking:** Same user cannot book the same trip twice (`409` + unique compound index `{ userId: 1, tripId: 1 }`).
- **Departure lock:** Departed trips cannot be booked, edited, or cancelled (`409`), and do not appear in active **My Bookings**.
- **Ownership check:** Users can only view, edit, or cancel their own bookings (`404` for other users' IDs).
- **Role-aware access (`user` | `admin`):** Non-admins calling admin endpoints receive `403`.
- **Live seat capacity:** Each trip tracks `capacity` and atomic `bookedSeats` to prevent concurrent overbooking (`409`).
- **Sort persistence:** Trip sort preference (`departure`, `fare`, `duration`) persists in `localStorage`.

---

## Setup & Run Locally

### 1. Backend (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set your MongoDB Atlas connection string (`MONGO_URI`) and a strong `JWT_SECRET` (see `backend/.env.example` for all supported variables).

Seed the database (8 demo users + 20 passenger accounts, 20 relative-date trips, 3 disruption notices, and 75 sample bookings) and start the API server:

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

The test suite runs against an in-memory MongoDB instance (`mongodb-memory-server`) and verifies **22 tests across 4 suites** (`tests/api.test.js`, `tests/ticketing.test.js`, and `tests/plannerFeatures.test.js`):
- Security headers (`helmet`) & auth rate limiting (`429` + `Retry-After`)
- All 8 Assignment 3 booking/auth/RBAC/concurrency rules
- Ticket code generation, verification, backfill, and double-cancel race safety
- Sample dataset parsing, `timeWindow` & `q` search, `fareNote`, **Saved Trips** persistence, **Disruption** RBAC/CRUD, and 75-booking seeding

---

## Demo Accounts

| Username | Password | Role |
| :--- | :--- | :--- |
| `test` | `test123` | `user` |
| `bob`, `carol`, `dave`, `erin`, `frank`, `grace` | `<name>123` | `user` |
| `passenger1` – `passenger20` | `pass1234` | `user` (seeded with 75 sample bookings) |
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
| `GET /api/trips/meta/cities` | Auth | `200`, `401` | Distinct origin/destination cities and popular routes |
| `POST /api/trips` | Admin | `201`, `401`, `403`, `409`, `422` | Create a new trip |
| `DELETE /api/trips/:id` | Admin | `200`, `401`, `403`, `404` | Delete a trip and its bookings/saved entries |
| `GET /api/trips/:id/manifest` | Admin | `200`, `400`, `401`, `403`, `404` | List passengers, seat counts, and ticket codes for a trip |
| `GET /api/admin/summary` | Admin | `200`, `401`, `403` | Route occupancy % & estimated revenue table |
| `GET /api/audit` | Admin | `200`, `401`, `403` | Read the 15 latest booking events, trip deletions, and conflicts |
| `GET /api/bookings` | Auth | `200`, `401` | List current user's active bookings |
| `POST /api/bookings` | Auth | `201`, `401`, `404`, `409`, `422` | Book `1..4` seats on an upcoming trip |
| `PUT /api/bookings/:id` | Auth | `200`, `401`, `404`, `409`, `422` | Update passenger name or seats |
| `DELETE /api/bookings/:id` | Auth | `200`, `401`, `404`, `409` | Cancel own booking (locked after departure) |
| `GET /api/tickets/:code` | Auth | `200`, `401`, `404`, `422` | Verify a ticket code (owner or admin) |
| `GET /api/saved-trips` | Auth | `200`, `401` | List current user's bookmarked/saved trips |
| `POST /api/saved-trips/:tripId` | Auth | `201`, `401`, `404` | Save/bookmark a trip |
| `DELETE /api/saved-trips/:tripId` | Auth | `200`, `401` | Remove a trip from saved trips |
| `GET /api/disruptions` | Auth | `200`, `401` | List active service disruption notices (admins can pass `?all=true`) |
| `POST /api/disruptions` | Admin | `201`, `401`, `403`, `422` | Publish a service disruption notice |
| `PATCH /api/disruptions/:id` | Admin | `200`, `401`, `403`, `404`, `422` | Resolve, reopen, or update a disruption notice |
| `DELETE /api/disruptions/:id` | Admin | `200`, `401`, `403`, `404` | Delete a disruption notice |

---

## Core Web Engineering Concepts

- **Data Parsing:** `backend/src/data/sample-dataset.json` supplies the sample schedule, fare notes, and disruption notices. `backend/src/utils/datasetParser.js` (`parseSampleDataset`) reads, validates (via `zod`), normalizes relative `dayOffset` + `HH:MM` departure times into `Date` objects, and isolates malformed rows without crashing imports.
- **Search / Filter API:** `GET /api/trips` supports multi-criteria filtering (`origin`, `destination`, `date`, `timeWindow` for morning/afternoon/evening/night, keyword `q`, `busType`) and sorting (`departure`, `fare`, `duration`).
- **HTTP:** RESTful endpoints with semantic methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), explicit status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`), `HttpOnly` JWT cookies, `helmet` security headers, and `RateLimit` / `Retry-After` headers.
- **Persistence:** MongoDB + Mongoose models (`User`, `Trip`, `Booking`, `SavedTrip`, `Disruption`, `AuditLog`) persist accounts, schedules, seat reservations, bookmarked trips, and disruption notices; `localStorage` persists the user's preferred trip sort order across sessions.
- **Asynchronous UI:** React pages (`SearchPage`, `SavedTripsPage`, `TimetablePage`, `MyBookingsPage`, `AdminPage`) use `fetch` (`apiRequest`), loading/error states, optimistic/async save toggles, and a request-sequence guard (`latestTripRequest`) to prevent stale search responses from overwriting newer filters.

---

## Limitations & Known Constraints

- **Supplied Sample Dataset (No Live Telemetry):** Routes, departure times, fares, and service disruption notices come from a supplied sample JSON dataset (`backend/src/data/sample-dataset.json`) and admin edits rather than a live GTFS/GPS bus feed.
- **Local Timezone Assumption:** Seeded `HH:MM` departure times are resolved relative to the server's local timezone (`resolveRelativeDate`).
- **In-Memory Rate Limiting:** `express-rate-limit` counters are stored per running Node.js process rather than in a distributed store like Redis.
- **No Payment Gateway:** Fares and fare notes are informational; bookings reserve seats without processing real financial transactions.
- **Authentication Scope:** All schedule and disruption endpoints require an authenticated session (`401` when signed out), matching the course's authenticated-planner specification.

---

## Deployment (Render)

- **Live URL:** https://local-bus-schedule-planner.onrender.com/

The root [Dockerfile](Dockerfile) builds the React (`frontend/`) bundle and copies it into `backend/public/` so Express serves both the API (`/api/*`) and the SPA from a **single Render Web Service** (same-origin `HttpOnly` cookies, no separate frontend rewrite rules needed).

### Render Environment Variables
Set these in the Render dashboard (matching `backend/.env.example`):
- `NODE_ENV=production`
- `RENDER=true`
- `MONGO_URI=<your MongoDB Atlas connection string>`
- `JWT_SECRET=<strong random secret>`
- `CLIENT_ORIGIN=https://local-bus-schedule-planner.onrender.com`

---

## Visual Assets & AI Disclosure

- Reused visual assets (`bus.png`, `map.jpeg`, `location.png`, `location_prem.png`) are stored in `frontend/public/img/`.
- QR codes are generated with the `qrcode` npm package (MIT).
- AI coding assistance was used to scaffold and verify components, filters, ticketing, and test suites; all business rules, schemas, and API tests were reviewed and verified locally.
