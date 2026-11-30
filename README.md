# Local Bus Schedule Planner (25)
***Note: Switch to ``` assign2 ``` branch to see code for Assignment 2***

***Note: Switch to the `assign1` branch to see the code for Assignment 1 (client-side version).***

A server-backed inter-city bus planner. Log in, search trips, book a bus for a named passenger, edit or cancel your bookings, and browse the full timetable. Assignment 2 adds a PHP back end, a database, a JSON API, sessions and CSRF protection to the Assignment 1 front end.

**url:** https://local-bus-schedule-planner.onrender.com/

**Course:** Web Engineering (5th Semester)

**Project Number:** 25

**Author:** Armaghan Mahmood Shams

**Tech:** PHP 8.5 (PDO), SQLite, HTML5, CSS3, Vanilla JavaScript (Fetch, async/await)

> Independent student project for educational purposes. It is not affiliated with Faisal Movers. All routes, times and fares are sample data.

Test cases and results are in [TESTS.md](TESTS.md).

---

## Assigned idea and rule

**Idea:** Local Bus Schedule Planner (project 25).

**Rule:** *(paste the exact wording of your assigned rule from the brief here)*

How the app applies it:
- A user can keep at most **5 active bookings**. The server rejects a sixth with a clear message.
- A booking is for one specific bus on one specific date, and the same bus cannot be booked twice by the same user.
- A bus that has already departed cannot be booked or edited, and departed bookings no longer appear in **My Bookings**.

---

## Screenshots


| Login | Search results |
| :---: | :---: |
| ![Login page](screenshots/login.png) | ![Search results](screenshots/search-results.png) |

| Booking form on a result card | My Bookings |
| :---: | :---: |
| ![Book a bus](screenshots/book-form.png) | ![My Bookings](screenshots/my-bookings.png) |

| Editing a booking | Empty and error states |
| :---: | :---: |
| ![Edit booking](screenshots/edit-bookings.png) | ![Empty state](screenshots/empty-state.png) |

| Desktop | Mobile |
| :---: | :---: |
| ![Desktop home](screenshots/desktop-home.png) | ![Mobile home](screenshots/mobile-home.jpeg) |

 
![Timetable](screenshots/timetable.png)
---

## Setup and run

### Requirements

- **PHP 8.5** with these extensions enabled: `pdo_sqlite`, `sqlite3`, `mbstring`
- No MySQL, Node.js or other packages are needed. The database is a single SQLite file.

Check your PHP:

```
php -v
php -m
```

`pdo_sqlite`, `sqlite3` and `mbstring` must appear in the list.

**If an extension is missing (Windows):** find your `php.ini` with `php --ini`. If it says "Loaded Configuration File: (none)", copy `php.ini-development` to `php.ini` in the folder that contains `php.exe`. Then open `php.ini`, remove the `;` from these lines, save, and open a new terminal:

```
extension_dir = "ext"
extension=pdo_sqlite
extension=sqlite3
extension=mbstring
```

### Run the app

From the project root:

```
php database/seed.php
php -S localhost:8000 -t public
```

1. `seed.php` creates `database/app.db`, builds the tables, and inserts 7 users and 20 trips. It prints `Users: 7` and `Trips: 20`. Run it again at any time to reset the data (trip dates are generated relative to today).
2. The second command starts the server with `public/` as the web root. Keep it running.
3. Open `http://localhost:8000/login.php` and log in.

### Demo accounts

These are fake accounts created only by the seed script. No real credentials are in this repository.

| Username | Password |
| :--- | :--- |
| test | test123 (used for testing)|
| bob | bob123 |
| carol | carol123 |
| dave | dave123 |
| erin | erin123 |
| frank | frank123 |
| grace | grace123 |

The first account is used in placeholder values for testing purposes

Only password hashes (`password_hash()`) are stored in the database.

---

## Features

**Accounts and sessions**
- Login and logout with PHP sessions. The session ID is regenerated on login.
- Every page and API endpoint requires a login. API calls without one return `401`.

**Trip search**
- Choose origin and destination, then optionally narrow by date, earliest departure, maximum fare and bus type.
- Sort by earliest departure, lowest fare or shortest trip. The sort choice is remembered in `localStorage` (the only thing stored in the browser, and it is not sensitive).
- Results load with Fetch and `async/await`, with **loading, success, empty and error** states and no page reload.

**Bookings (full CRUD)**
- **Create:** enter a passenger name and number of seats (1 to 4) on a result card and book.
- **Read:** My Bookings lists only your own bookings, with a count badge in the navigation.
- **Update:** edit the passenger name and seats of an existing booking.
- **Delete:** cancel a booking.

**Interface**
- Route map background and moving bus animation on the login page and welcome banner.
- Responsive layout, live timetable filter by city.

---

## JSON API

All endpoints return JSON and need a logged-in session. Write requests also need the header `X-CSRF-Token`.

| Method | Endpoint | Purpose | Main errors |
| :--- | :--- | :--- | :--- |
| GET | `/api/trips.php` | Timetable, filtered by `origin`, `destination`, `date`, `time`, `maxFare`, `busType`, `sort` | 401, 422 |
| GET | `/api/trips.php?meta=cities` | City lists for the dropdowns | 401 |
| GET | `/api/bookings.php` | Your active bookings | 401 |
| POST | `/api/bookings.php` | Create a booking (`trip_id`, `passenger_name`, `seats`) | 401, 403, 404, 409, 422 |
| PUT | `/api/bookings.php` | Update a booking (`id`, `passenger_name`, `seats`) | 401, 403, 404, 422 |
| DELETE | `/api/bookings.php?id=N` | Delete a booking | 401, 403, 404 |

---

## Security measures

- **Prepared statements:** every query that includes user input uses PDO placeholders. The only dynamic SQL is `ORDER BY`, which is chosen from a fixed whitelist.
- **Server-side validation:** names, seat counts, dates, times, fares, bus types and IDs are all checked on the server. Browser validation is only a convenience.
- **Output encoding:** `htmlspecialchars()` in PHP and `escapeHTML()` in JavaScript (never raw values in `innerHTML`).
- **Session ownership:** bookings are read, updated and deleted with `WHERE id = :id AND user_id = :uid`, so one user cannot touch another user's data (the API returns `404`).
- **CSRF protection:** a per-session token is checked with `hash_equals()` on every login, logout, and write request.
- **Session cookie:** `HttpOnly` and `SameSite=Lax`.
- **Private files:** only `public/` is web-accessible. The database, config and bootstrap code sit outside it.
- **Errors:** database errors are logged, not shown to users.

---

## Project structure

```
project/
├── README.md
├── TESTS.md                test cases and expectations
├── .gitignore
├── config/
│   └── db.php              PDO connection to SQLite
├── database/
│   ├── schema.sql          users, trips, bookings tables
│   └── seed.php            creates tables, inserts 7 users and 20 trips
├── src/
│   └── bootstrap.php       session, CSRF, JSON and login helpers
├── tests/                  test results and screenshots
├── screenshots/
└── public/                 web root
    ├── index.php           main page (requires login)
    ├── login.php
    ├── logout.php
    ├── script.js           Fetch calls, rendering, booking logic
    ├── style.css
    ├── api/
    │   ├── trips.php
    │   └── bookings.php
    └── img/
```

`database/app.db` is generated by the seed script and is not committed.

## Where to find things (for changes)

| To change... | Look in |
| :--- | :--- |
| Sample routes, fares, times | `database/seed.php` (the `$trips` array), then re-run the seed |
| Booking limit or seat range | `MAX_BOOKINGS`, `MAX_SEATS` in `public/api/bookings.php` and `MAX_BOOKINGS` in `public/script.js` |
| Passenger name rule | `validated_fields()` in `bookings.php` and `NAME_PATTERN` in `script.js` |
| Search filters | `public/api/trips.php` (validation and query) and `runSearch()` in `script.js` |
| Login and session behaviour | `public/login.php`, `src/bootstrap.php` |
| Look and feel | `public/style.css` |

---

## Testing

Seven test cases (invalid input, successful update, unauthorized access, another user's booking, missing CSRF token, duplicate booking, invalid search input) with requests, expected results, actual results and screenshots are in [TESTS.md](TESTS.md).

---

## Credits and reused assets

- **Font:** [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) via Google Fonts (SIL Open Font License).
- **Images** (`bus.png`, `location.png`, `location_prem.png`, `map.jpeg`): *(add the source and licence of each image here)*.
- **PHP and SQLite:** used through PHP's built-in PDO driver. No third-party libraries or frameworks are used.
- **Timetable data:** invented sample data based on public timetables.
- **AI Usage:** assitance is taken from Claude, but only for debugging and enhancement, the idea and skeleton remains original

## Deployment note

**Live demo:** https://local-bus-schedule-planner.onrender.com/

The app is deployed on [Render](https://render.com) as a Docker web service (free tier), built from the `Dockerfile` in this repository. On every start the container runs `php database/seed.php` to rebuild the database, then serves the `public/` folder with PHP's built-in web server.

**Limitations of the free tier:**
- The service spins down after 15 minutes without traffic. The first request afterwards can take around a minute while it restarts.
- The filesystem is temporary. The SQLite database is rebuilt from the seed script on each restart, so bookings made on the live site are not kept and all users are logged out.
- The demo accounts are public (see "Demo accounts"), so the live site is for demonstration only.

**If the live site is unavailable**, run the app locally with the steps in "Setup and run". That is the primary way to run the project.

**To deploy your own copy:**
1. Push this repository to GitHub.
2. On Render, choose **New**, then **Web Service**, and connect the repository.
3. Set the runtime to **Docker**, choose the **Free** instance type, and create the service.
4. When the build finishes, open `https://<your-service-name>.onrender.com/login.php`.

The app needs PHP, so it cannot run on static hosts such as GitHub Pages. The session cookie is marked `Secure` automatically when the site is served over HTTPS.


## Privacy

No credentials, API keys or private data are in this repository. The demo accounts are fake and exist only in the seed script. The generated database file is excluded by `.gitignore`.
