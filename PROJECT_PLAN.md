# Group Project Plan — Local Bus Schedule Planner (Project 25)

**Course:** Web Engineering (5th Semester)  
**Team Members:** Armaghan Mahmood Shams, Hamza, Ahmed  
**Base Stack (Extending Assignment 3):** React (Vite), Express REST API, MongoDB Atlas + Mongoose, `HttpOnly` JWT Cookies, `bcryptjs`, `zod`, Docker + Render  
**Sprint Window:** **Tonight → Tomorrow Night (~24–36 Hours)**

---

## 1. Project Purpose & Core Rules Preserved

This project extends Assignment 3's **Local Bus Schedule Planner (MERN)** into a cohesive group product with visible, demo-ready workflows built in a fast 24–36 hour sprint.

### Carry-Forward Rules (Must Stay Intact)
- Authenticated access via `HttpOnly` JWT cookies (`401` when unauthenticated).
- `1–4` seats per booking (`422` on invalid input) and max `5` active upcoming bookings per user (`409` on 6th).
- No duplicate booking for the same `userId + tripId` (`409` + unique compound index).
- Departure lock: departed trips cannot be booked or edited (`409`).
- Ownership & role checks: users manage only their own bookings (`404` otherwise); admin routes require `role === "admin"` (`403` otherwise).

---

## 2. Visible Modules to Build (High-Impact & Fast)

1. **Printable / PDF E-Ticket Modal:**  
   Displays a unique `ticketCode` (e.g., `FM-2026-8F3K2A`), passenger name, seats, origin/destination, departure time, total fare, and a QR/reference block styled with `@media print` CSS for clean `window.print()` / Save-as-PDF output.
2. **Live Seat-Map / Capacity Meter:**  
   Compact occupancy progress bar on every trip card (e.g., `36 / 40 booked`) paired with low-seat warning pills (e.g., `"Only 2 left"`) and `"Sold Out"` state.
3. **Booking Limit & Cutoff Indicators:**  
   Visual `X / 5` active-trips progress meter in **My Bookings**, plus a departure countdown / lock badge on trips approaching departure cutoff.
4. **Route Filter Chips & Comparison Badges:**  
   One-click filter chips for `busType` (`Standard`, `Executive`, `Executive Plus`) and popular city pairs, plus automatic `"Cheapest"` and `"Fastest"` badges on the matching search results.
5. **Admin Occupancy Bars & Sold-Out Counter:**  
   Horizontal per-route occupancy bars, a **Departed vs. Upcoming** trip toggle, and a **Sold Out** trip KPI counter on `/admin`.
6. **Concurrency Conflict & Sync Toasts:**  
   Atomic MongoDB seat-reservation check (`409 Conflict` when seats fill up concurrently) paired with an inline toast/banner (*"Seats just filled up — refreshing availability"*), automatic trip-card refresh, and a retry control.
7. **Recent Activity / Audit Strip:**  
   Read-only live feed (backed by a lightweight `AuditLog` collection) showing recent booking creates, edits, cancellations, admin trip deletions, and `409` conflict events.
8. **Inline Edit-Booking Fare Delta Preview *(Extra)*:**  
   When editing seat count in **My Bookings**, show the live fare change (e.g., `Rs. 2,400 → Rs. 3,600`) before saving.
9. **Cancel Confirmation Modal *(Extra)*:**  
   Lightweight confirmation modal before `DELETE /api/bookings/:id` so users don't cancel a trip by accident.
10. **Admin Trip Passenger Manifest Modal *(Extra)*:**  
    Click any trip in `/admin` to view its booked passengers, seat counts, and `ticketCode`s in a read-only table.

---

## 3. Team Division (3 Members, Separate Branches)

Each member owns a vertical slice (backend + frontend + tests) on **their own separate branch**:

| Member | Branch Name | Assigned Visible Modules & Backend Work |
| :--- | :--- | :--- |
| **Armaghan** | `armaghan/concurrency-booking` | **Concurrency & Capacity Slice:** Atomic seat-reservation logic + `Promise.all` concurrency test (`backend/tests/`), **Concurrency Conflict & Sync Toasts** (auto-refresh + retry), **Live Seat-Map / Capacity Meter** (`36 / 40 booked`, `"Only 2 left"`), and Docker/Render deployment. |
| **Hamza** | `hamza/ticketing-print` | **Ticketing & Passenger Flow Slice:** `ticketCode` generation on booking + ticket verification endpoint, **Printable / PDF E-Ticket Modal** (`@media print` + QR/reference block), **Booking Limit (`X / 5` meter) & Cutoff Indicators**, **Inline Fare Delta Preview**, and **Cancel Confirmation Modal**. |
| **Ahmed** | `ahmed/admin-ux-security` | **Admin, Search UX & Audit Slice:** **Route Filter Chips & `"Cheapest"` / `"Fastest"` Badges**, **Admin Occupancy Bars, Sold-Out Counter & Departed/Upcoming Toggle**, **Trip Passenger Manifest Modal**, **Recent Activity / Audit Strip** (`AuditLog` model + `GET /api/audit`), plus `helmet` / rate-limit hardening. |

---

## 4. Git Branching & Collaboration Rules

1. **Work on Separate Branches Only:**
   - Do **not** commit directly to `main` or `assign3` integration head without a PR/merge.
   - **Armaghan** → `armaghan/concurrency-booking`
   - **Hamza** → `hamza/ticketing-print`
   - **Ahmed** → `ahmed/admin-ux-security`
2. **Traceable History:**
   - Open a GitHub Issue per module, commit with clear human messages, and merge via Pull Request (`Closes #<issue>`) with teammate review.
   - Keep `.env`, credentials, and `node_modules/` out of Git; keep `backend/.env.example` updated.
   - Cite reused assets in `README.md` and disclose AI assistance.

---

## 5. 24–36 Hour Sprint Schedule (Tonight → Tomorrow Night)

| Window | Goal | Owner(s) |
| :--- | :--- | :--- |
| **Tonight (Hours 1–3)** | Create branches (`armaghan/...`, `hamza/...`, `ahmed/...`), update `Booking` (`ticketCode`) & `AuditLog` schemas, and lock API contract. | All 3 |
| **Tonight (Hours 4–8)** | Build core slices: atomic booking + concurrency toast (Armaghan), E-ticket modal + `X/5` meter (Hamza), filter chips + admin bars + audit strip (Ahmed). | Parallel on separate branches |
| **Tomorrow Morning (Hours 9–14)** | Write/run `npm test` (concurrency `Promise.all`, ticket code, admin/audit tests), merge PRs into integration branch, resolve conflicts. | All 3 |
| **Tomorrow Afternoon (Hours 15–20)** | End-to-end UI check (desktop + mobile + print-to-PDF), deploy Docker image to Render, seed MongoDB Atlas, capture screenshots. | Armaghan + All |
| **Tomorrow Night (Hours 21–24)** | Update `README.md` + concept-mapping report summary, verify live Render URL, and rehearse Viva walkthrough. | All 3 |

---

## 6. Assessment Checklist (100 Marks / 40% Course Weight)

- [ ] **Individual Contributions (15):** Separate branches, traceable commits, PRs, and issues for Armaghan, Hamza, and Ahmed.
- [ ] **Viva 1 (10):** Clear scope, added visible modules, data model, and member roles.
- [ ] **Report (20):** Maps course concepts (REST, status codes, async/await, validation, RBAC, concurrency, print CSS, testing) to exact code paths.
- [ ] **Viva 2 (20):** Every member can trace any feature end-to-end.
- [ ] **Final Code & Repo (15):** Clean README, `.env.example`, seed data, passing `npm test`, zero leaked secrets.
- [ ] **Working Website (20):** Live/runnable responsive app with all visible modules working end-to-end.
