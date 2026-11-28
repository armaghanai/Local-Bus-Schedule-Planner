# Tests: Faisal Movers Bus Planner (Assignment 2)

Demo accounts used: `alice` / `alice123` (user A) and `bob` / `bob123` (user B). Database reset with `php database/seed.php` before testing.

## Summary

| # | Test | Type | Expected | Actual | Result |
|---|------|------|----------|--------|--------|
| 1 | Invalid input: empty passenger name | Invalid/missing input | 422 | ____ | ____ |
| 2 | Successful update of own booking | Successful update | 200, change visible in UI | ____ | ____ |
| 3 | Bookings requested with no session | Unauthorized | 401 | ____ | ____ |
| 4 | User B edits user A's booking | Invalid operation (ownership) | 404 | ____ | ____ |
| 5 | Write request without CSRF token | CSRF protection | 403 | ____ | ____ |
| 6 | Duplicate booking of the same bus | Invalid operation | 409 | ____ | ____ |
| 7 | Trip search with an invalid date | Invalid input | 422 | ____ | ____ |

## How to repeat these tests

1. From the project root run `php database/seed.php`, then `php -S localhost:8000 -t public`.
2. Log in at `http://localhost:8000/login.php`.
3. For Postman, copy the `PHPSESSID` cookie from the browser (DevTools, Application, Cookies) and the CSRF token from the page source (`<meta name="csrf-token">`).
4. Send write requests with the header `X-CSRF-Token: <token>` and `Content-Type: application/json`.
5. The CSRF token belongs to a session, so user B needs their own cookie and token.

---

## Test 1: Invalid input (empty passenger name)

- **Tool:** Postman
- **Logged in as:** alice
- **Request:** `POST http://localhost:8000/api/bookings.php`
- **Headers:** `Cookie: PHPSESSID=...`, `X-CSRF-Token: ...`, `Content-Type: application/json`
- **Body:**
  ```json
  {"trip_id": 2, "passenger_name": "", "seats": 1}
  ```
- **Expected:** `422` with an error message about the passenger name. No row is added to `bookings`.
- **Actual:** ____
- **Result:** ____

![Test 1: empty name returns 422](tests/test1.png)


---

## Test 2: Successful update of own booking

- **Tool:** Browser (and optionally Postman)
- **Logged in as:** alice, who already has a booking for the passenger name "Alice Khan", 1 seat
- **Steps:** in **My Bookings**, click **Edit**, change the name to "Alice Ahmed" and seats to 2, click **Save changes**.
- **Request made by the page:** `PUT /api/bookings.php` with body `{"id": <booking id>, "passenger_name": "Alice Ahmed", "seats": 2}`
- **Expected:** `200`. The card updates without a page reload and shows the new name, seat count and total fare. The message "Booking updated." appears.
- **Actual:** ____
- **Result:** ____

![Test 2: before the update](tests/test2a.png)
![Test 2: after the update](tests/test2b.png)

---

## Test 3: Unauthorized (no session)

- **Tool:** Postman, with cookies cleared (or a private browser window)
- **Request:** `GET http://localhost:8000/api/bookings.php`
- **Expected:** `401` with `{"error":"Not logged in"}`
- **Actual:** ____
- **Result:** ____

![Test 3: no session returns 401](tests/test3.png)

---

## Test 4: Invalid operation (another user's booking)

- **Tool:** Postman
- **Setup:** alice creates a booking and the booking `id` is noted (for example `1`). Then log in as **bob** (separate cookie and CSRF token).
- **Request (as bob):** `PUT http://localhost:8000/api/bookings.php`
- **Body:**
  ```json
  {"id": 1, "passenger_name": "Hacked", "seats": 4}
  ```
- **Expected:** `404` with `{"error":"Booking not found."}`. Alice's booking is unchanged.
- **Actual:** ____
- **Result:** ____


![Test 4: bob cannot edit alice's booking](tests/test4.png)

---

## Test 5: Missing CSRF token

- **Tool:** Postman
- **Logged in as:** alice (valid `PHPSESSID` cookie)
- **Request:** `POST http://localhost:8000/api/bookings.php` with **no** `X-CSRF-Token` header
- **Body:**
  ```json
  {"trip_id": 2, "passenger_name": "Alice Khan", "seats": 1}
  ```
- **Expected:** `403` with `{"error":"Invalid CSRF token"}`. No row is added.
- **Actual:** ____
- **Result:** ____

![Test 5: missing CSRF token returns 403](tests/test5.png)

---

## Test 6: Duplicate booking

- **Tool:** Browser or Postman
- **Logged in as:** alice, who has already booked trip 2
- **Request:** `POST http://localhost:8000/api/bookings.php` with the same `trip_id` and a valid CSRF token
- **Body:**
  ```json
  {"trip_id": 2, "passenger_name": "Alice Khan", "seats": 1}
  ```
- **Expected:** `409` with `{"error":"You have already booked this bus."}`
- **Actual:** ____
- **Result:** ____

![Test 6: duplicate booking returns 409](tests/test6.png)

---

## Test 7: Invalid search input (server-side validation)

- **Tool:** Browser address bar (logged in) or Postman
- **Request:** `GET http://localhost:8000/api/trips.php?date=abc`
- **Expected:** `422` with `{"error":"Date must be in YYYY-MM-DD format."}`
- **Actual:** ____
- **Result:** ____

![Test 7: invalid date returns 422](tests/test7a.png)
![Test 7: invalid fare returns 422](tests/test7b.png)
![Test 7: unknown bus type returns 422](tests/test7c.png)

---

## UI states (checked in the browser)

| State | How it was triggered | Screenshot |
|-------|----------------------|------------|
| Loading | Click Search and watch "Searching for buses..." | ____ |
| Success | Search Rawalpindi to Lahore | ____ |
| Empty | Search with maximum fare `10` | ____ |
| Error | Stop the server, then click Search | ____ |

## Security checks

- All queries that include user input use PDO prepared statements.
- Output is HTML-encoded (`escapeHTML` in JavaScript, `htmlspecialchars` in PHP).
- `database/app.db` is not reachable from the browser: `http://localhost:8000/database/app.db` returns 404 because only `public/` is served.
- Ownership is enforced in SQL (`WHERE id = :id AND user_id = :uid`).
- Browser storage holds only the sort-order preference (`fmSortPref`).