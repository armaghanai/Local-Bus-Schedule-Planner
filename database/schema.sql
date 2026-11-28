CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL
);
CREATE TABLE trips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,            -- FM-01 etc.
  trip_date TEXT NOT NULL,       -- YYYY-MM-DD
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  departure TEXT NOT NULL,
  duration_min INTEGER NOT NULL,
  arrival TEXT NOT NULL,
  next_day INTEGER NOT NULL DEFAULT 0,
  fare INTEGER NOT NULL,
  bus_type TEXT NOT NULL
);
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  trip_id INTEGER NOT NULL REFERENCES trips(id),
  passenger_name TEXT NOT NULL,
  seats INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, trip_id)
);