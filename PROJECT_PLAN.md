# Group Project Plan — Local Bus Schedule Planner (Project 25)

**Course:** Web Engineering (5th Semester)  
**Team Members:** Armaghan Mahmood Shams, Hamza, Ahmed  
**Base Stack (Extending Assignment 3):** React (Vite), Express REST API, MongoDB Atlas + Mongoose, `HttpOnly` JWT Cookies, `bcryptjs`, `zod`, Docker + Render  
**Timeline:** 2–3 Months (aligned to Viva 1, Report, Viva 2, and Final Submission)

---

## 1. Project Purpose & Scope

This project extends the Assignment 3 **Local Bus Schedule Planner (MERN)** into a production-ready group product while preserving the core user problem: helping inter-city passengers search upcoming buses, reserve seats within fair limits, and manage their bookings reliably.

### Core Rules Preserved from Assignment 3
- Authenticated access via `HttpOnly` JWT cookies (`401` when unauthenticated).
- `1–4` seats per booking (`422` on invalid input) and max `5` active upcoming bookings per user (`409` on 6th).
- No duplicate booking for the same `userId + tripId` (`409` + unique compound index).
- Departure lock: departed trips cannot be booked or edited (`409`).
- Ownership & role checks: users manage only their own bookings (`404` otherwise); admin routes require `role === "admin"` (`403` otherwise).

---

## 2. Planned Modules & Improvements

### Module 1 — Concurrency-Safe Booking & Seat Selection
- **Problem Solved:** In Assignment 3, two users booking the last 2 seats at the exact same millisecond could pass the `remainingSeats` check before either `Booking.create()` finished.
- **Improvements:**
  - **Atomic Seat Reservation:** Use MongoDB transactions (replica set / Atlas) or an atomic `Trip.findOneAndUpdate` conditional decrement (`bookedSeats + seats <= capacity`) so concurrent `Promise.all` requests never overbook a bus (`409 Conflict` for the losing request).
  - **Interactive Seat Map:** Store `bookedSeatNumbers: [Number]` on `Trip` and `seatNumbers: [Number]` on `Booking` so passengers can pick specific seats (e.g., `12A`, `12B` or `1..40`) with real-time taken/available visual states.

### Module 2 — Printable E-Ticket & Boarding Pass System
- **Problem Solved:** Passengers currently see a booking row in **My Bookings**, but have no formal ticket to save, print, or verify at boarding.
- **Improvements:**
  - **Unique Ticket Code & Verification:** Generate a unique `ticketCode` (e.g., `FM-2026-8F3K2A`) and QR/verification payload on booking creation.
  - **Print-Ready Boarding Pass View (`/tickets/:bookingId`):** Clean React ticket view styled with `@media print` CSS (hides navbar/buttons, formats a crisp boarding pass with passenger name, `ticketCode`, route, departure time, seat numbers, bus class, fare total, and QR code) so `window.print()` or **Save as PDF** works cleanly.
  - **Ticket Verification Endpoint (`GET /api/tickets/verify/:ticketCode`):** Allows admin/conductor accounts to verify a ticket's validity and mark it as `checkedIn` (`PATCH /api/tickets/:ticketCode/checkin`).

### Module 3 — Passenger Search, Filters & Accessibility UX
- **Improvements:**
  - **Multi-criteria Filtering & Persistence:** Filter by origin, destination, date, bus class, and price ceiling, with `localStorage` sort persistence (`departure`, `fare`, `duration`).
  - **Clear Feedback & Error States:** Confirmation dialogs before cancelling bookings, loading skeletons, empty-state guidance, and ARIA/keyboard accessibility across forms, modals, and tables.

### Module 4 — Admin Fleet Operations & Route Analytics
- **Improvements:**
  - **Trip Management (`POST`, `PUT`, `DELETE /api/trips/:id`):** Admins can create, update fares/capacity/departure times, or cancel upcoming trips.
  - **Passenger Manifest & Check-In:** View booked passengers and seat numbers per trip (`GET /api/admin/trips/:id/manifest`) and verify/check in tickets.
  - **Route Occupancy & Revenue Summary:** Enhanced `/api/admin/summary` with route-level occupancy %, revenue totals, and visual progress bars.

### Module 5 — Security Hardening, Automated Tests & Deployment
- **Improvements:**
  - **Security:** `helmet` HTTP security headers, `express-rate-limit` on `/api/auth/login` and `/api/auth/register`, strict `zod` validation, and sanitized error responses.
  - **Tests:** Extend `backend/tests/` with **concurrency race-condition tests** (firing parallel `POST /api/bookings` requests for the final seats), **ticket generation/verification/check-in tests**, and **frontend smoke tests**.
  - **Deployment:** Multi-stage `Dockerfile` deployed on Render with MongoDB Atlas, `.env.example` kept current, and secrets excluded from Git.

---

## 3. Team Division (3 Members)

Each member owns a complete vertical slice (backend API + frontend UI + automated tests) so everyone has traceable GitHub commits, PRs, and full-stack understanding for Viva 1 and Viva 2.

| Member | Branch Name | Owned Modules & Deliverables |
| :--- | :--- | :--- |
| **Armaghan** | `armaghan/concurrency-booking` | **Concurrency-Safe Booking Engine & Seat Allocation:** Atomic seat reservation / MongoDB transaction logic, `seatNumbers` schema updates, interactive seat-picker UI component, concurrency race-condition tests (`Promise.all`), and Docker/Render deployment maintenance. |
| **Hamza** | `hamza/ticketing-print` | **Printable E-Ticket & Verification System:** `ticketCode` generation on booking, `GET /api/bookings/:id/ticket`, `GET /api/tickets/verify/:code`, `PATCH /api/tickets/:code/checkin`, `/tickets/:id` printable boarding pass page with `@media print` CSS + QR code, and ticket API tests. |
| **Ahmed** | `ahmed/admin-ux-security` | **Admin Manifest, UX, Accessibility & Security:** `PUT /api/trips/:id`, per-trip passenger manifest & check-in UI on `AdminPage`, enhanced search filters/empty states/ARIA accessibility, `helmet` + rate-limiting middleware, and admin/security tests. |

---

## 4. Git Branching & Collaboration Rules

To keep individual contributions clear and traceable for the **Individual Contributions (15 marks)** assessment:

1. **Separate Branches Required:**
   - `main` (or `project`) is the protected integration branch — **do not push directly to it**.
   - **Armaghan** works on `armaghan/concurrency-booking`
   - **Hamza** works on `hamza/ticketing-print`
   - **Ahmed** works on `ahmed/admin-ux-security`
2. **Issues & Pull Requests:**
   - Create a GitHub Issue for each task/sub-feature before coding.
   - Open a Pull Request from your personal branch into the integration branch, reference the Issue (`Closes #12`), and get at least **one teammate review** before merging.
3. **Clean Commit History & Security:**
   - Write clear, descriptive human commit messages explaining what changed and why.
   - Never commit `.env`, API keys, MongoDB credentials, or `node_modules/`. Keep `.env.example` updated.
   - Cite any reused assets/libraries in `README.md` and document AI assistance transparently.

---

## 5. 2–3 Month Milestone Plan

| Phase | Timing | Focus | Assessment Alignment |
| :--- | :--- | :--- | :--- |
| **Phase 1: Proposal & Design** | Weeks 1–2 | Finalize scope, ER/schema diagram, REST API contract, data-flow diagram, and GitHub Issues/branches. | **Viva 1 (10 marks)** |
| **Phase 2: Core Modules** | Weeks 3–6 | Each member implements their vertical slice on their own branch (concurrency booking, printable tickets, admin manifest & security). | **Individual Contributions (15 marks)** |
| **Phase 3: Integration & Testing** | Weeks 7–9 | Merge PRs, resolve conflicts, run concurrency + ticket + role tests, audit mobile responsiveness & accessibility, deploy to Render. | **Final Code (15) + Working Website (20)** |
| **Phase 4: Report & Viva Prep** | Weeks 10–12 | Write concept-mapping report with architecture/data-flow diagrams, test evidence, and conduct mock viva walkthroughs. | **Report (20) + Viva 2 (20)** |

---

## 6. Assessment Checklist (100 Marks / 40% Course Weight)

- [ ] **Individual Contributions (15):** Traceable commits, PRs, issues, and code ownership per member (`armaghan/...`, `hamza/...`, `ahmed/...`).
- [ ] **Viva 1 (10):** Clear user roles, added features, data model, HTTP/API design, and member responsibilities.
- [ ] **Report (20):** Maps course concepts (REST, HTTP status codes, async/await, validation, auth/RBAC, concurrency, accessibility, testing) to exact code paths with diagrams.
- [ ] **Viva 2 (20):** Every member can trace any workflow end-to-end and handle a live code modification.
- [ ] **Final Code & Repo (15):** Clean README, `.env.example`, seed script, automated tests, and zero leaked secrets.
- [ ] **Working Website (20):** Deployed/runnable responsive app verified end-to-end across all workflows.
