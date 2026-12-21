import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Trip } from '../models/Trip.js';
import { Booking } from '../models/Booking.js';

// Helper to build a Date relative to today at a local HH:MM time
function relativeDate(dayOffset, timeStr) {
  const [hours, mins] = timeStr.split(':').map(Number);
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hours, mins, 0, 0);
  return d;
}

const DEMO_USERS = [
  { username: 'test', password: 'test123', role: 'user' },
  { username: 'bob', password: 'bob123', role: 'user' },
  { username: 'carol', password: 'carol123', role: 'user' },
  { username: 'dave', password: 'dave123', role: 'user' },
  { username: 'erin', password: 'erin123', role: 'user' },
  { username: 'frank', password: 'frank123', role: 'user' },
  { username: 'grace', password: 'grace123', role: 'user' },
  { username: 'admin', password: 'admin123', role: 'admin' },
];

// 3 departed trips (-2, -1, -1 days) + 17 upcoming trips (+1 to +7 days) = 20 trips
const TRIP_TEMPLATES = [
  ['FM-01', -2, 'Rawalpindi', 'Peshawar', '08:00', 120, 900, 'Standard', 40],
  ['FM-02', -1, 'Lahore', 'Karachi', '09:30', 900, 6450, 'Executive', 40],
  ['FM-03', -1, 'Rawalpindi', 'Lahore', '14:00', 260, 2100, 'Executive Plus', 36],
  ['FM-04', 1, 'Rawalpindi', 'Peshawar', '07:30', 120, 950, 'Standard', 40],
  ['FM-05', 1, 'Rawalpindi', 'Peshawar', '12:00', 115, 1200, 'Executive', 40],
  ['FM-06', 1, 'Rawalpindi', 'Peshawar', '18:30', 120, 1500, 'Executive Plus', 36],
  ['FM-07', 1, 'Lahore', 'Karachi', '08:00', 960, 5800, 'Standard', 45],
  ['FM-08', 1, 'Lahore', 'Karachi', '16:30', 870, 7200, 'Executive Plus', 36],
  ['FM-09', 1, 'Lahore', 'Karachi', '21:00', 900, 6200, 'Executive', 40],
  ['FM-10', 2, 'Rawalpindi', 'Lahore', '07:00', 270, 1750, 'Standard', 40],
  ['FM-11', 2, 'Rawalpindi', 'Lahore', '11:00', 260, 2100, 'Executive', 40],
  ['FM-12', 2, 'Rawalpindi', 'Lahore', '15:30', 250, 2600, 'Executive Plus', 36],
  ['FM-13', 2, 'Multan', 'Faisalabad', '06:00', 180, 1100, 'Standard', 40],
  ['FM-14', 2, 'Multan', 'Faisalabad', '13:30', 170, 1400, 'Executive', 40],
  ['FM-15', 3, 'Lahore', 'Faisalabad', '07:00', 135, 1030, 'Standard', 40],
  ['FM-16', 3, 'Peshawar', 'Lahore', '20:30', 480, 3000, 'Executive', 40],
  ['FM-17', 4, 'Murree', 'Lahore', '23:45', 360, 2500, 'Executive Plus', 32],
  ['FM-18', 5, 'Karachi', 'Rawalpindi', '09:00', 1260, 6600, 'Executive', 40],
  ['FM-19', 6, 'Rawalpindi', 'Multan', '22:00', 480, 2620, 'Executive', 40],
  ['FM-20', 7, 'Rawalpindi', 'Sialkot', '19:00', 240, 2200, 'Executive Plus', 36],
];

export async function seedDatabase() {
  await Booking.deleteMany({});
  await Trip.deleteMany({});
  await User.deleteMany({});

  const userDocs = await Promise.all(
    DEMO_USERS.map(async (u) => ({
      username: u.username,
      passwordHash: await bcrypt.hash(u.password, 10),
      role: u.role,
    }))
  );
  const createdUsers = await User.insertMany(userDocs);

  const tripDocs = TRIP_TEMPLATES.map(
    ([code, offset, origin, destination, timeStr, durationMins, fare, busType, capacity]) => ({
      code,
      origin,
      destination,
      departureAt: relativeDate(offset, timeStr),
      durationMins,
      fare,
      busType,
      capacity,
    })
  );
  const createdTrips = await Trip.insertMany(tripDocs);

  return { users: createdUsers, trips: createdTrips };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  connectDB()
    .then(async () => {
      const { users, trips } = await seedDatabase();
      console.log(`Seeded ${users.length} users (7 user + 1 admin) and ${trips.length} trips.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
