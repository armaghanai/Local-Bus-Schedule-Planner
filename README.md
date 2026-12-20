# Local Bus Schedule Planner (Project 25)

***Note: Switch to `assign1` for Assignment 1 (client-side), `assign2` for Assignment 2 (PHP/SQLite), or `assign3` (current) for Assignment 3 (MERN).***

A full-stack inter-city bus schedule planner built with **MongoDB Atlas, Express, React (Vite), and Node.js**. Log in with `HttpOnly` JWT cookies, search upcoming departures with live seat availability, book up to 5 active trips, edit or cancel bookings, and manage routes from an admin-only view.

**Course:** Web Engineering (5th Semester)  
**Project Number:** 25  
**Author:** Armaghan Mahmood Shams  
**Tech Stack:** MongoDB Atlas + Mongoose, Express, React (Vite), Node.js, `bcryptjs`, `jsonwebtoken`, `zod`

> Independent student project for educational purposes. Not affiliated with Faisal Movers. All routes, times, and fares are sample data.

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

### 1. Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` and set your MongoDB Atlas connection string (`MONGO_URI`) and a strong `JWT_SECRET`.

Seed the database (7 demo users + 1 admin + 20 relative-date trips: 3 departed, 17 upcoming) and start the API server:

```bash
npm run seed
npm run dev
```

The API listens on `http://localhost:4000`.

### 2. Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:4000`.

### 3. Run Verification Tests

```bash
cd server
npm test
```

Tests run against an in-memory MongoDB instance (`mongodb-memory-server`) and verify all 8 assignment rules (`401`, `422`, `409`, `404`, `403`, departure lock, 5-booking cap, and seat capacity).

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
| `POST /api/auth/register` | Public | `201`, `409`, `422` | Register a new `user` account |
| `POST /api/auth/login` | Public | `200`, `401`, `422` | Sign in and set `HttpOnly` JWT cookie |
| `POST /api/auth/logout` | Public | `200` | Clear auth cookie |
| `GET /api/auth/me` | Auth | `200`, `401` | Return current authenticated user |
| `GET /api/trips` | Auth | `200`, `401`, `422` | Search/sort upcoming trips with `remainingSeats` |
| `GET /api/trips/meta/cities` | Auth | `200`, `401` | Distinct origin/destination cities |
| `POST /api/trips` | Admin | `201`, `401`, `403`, `409`, `422` | Create a new trip |
| `DELETE /api/trips/:id` | Admin | `200`, `401`, `403`, `404` | Delete a trip and its bookings |
| `GET /api/admin/summary` | Admin | `200`, `401`, `403` | Route occupancy % & estimated revenue table |
| `GET /api/bookings` | Auth | `200`, `401` | List current user's active bookings |
| `POST /api/bookings` | Auth | `201`, `401`, `404`, `409`, `422` | Book `1..4` seats on an upcoming trip |
| `PUT /api/bookings/:id` | Auth | `200`, `401`, `404`, `409`, `422` | Update passenger name or seats |
| `DELETE /api/bookings/:id` | Auth | `200`, `401`, `404` | Cancel own booking |

---

## Visual Assets & AI Disclosure

- Reused visual assets (`bus.png`, `map.jpeg`, `location.png`, `location_prem.png`) are stored in `client/public/img/` from the earlier assignment assets.
- AI coding assistance was used to scaffold and verify the MERN implementation; all business rules, schemas, and API tests were reviewed and verified locally.
