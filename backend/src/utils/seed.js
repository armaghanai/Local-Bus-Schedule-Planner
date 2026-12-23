import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Trip } from '../models/Trip.js';
import { Booking } from '../models/Booking.js';
import { SavedTrip } from '../models/SavedTrip.js';
import { Disruption } from '../models/Disruption.js';
import { loadSampleDataset } from './datasetParser.js';
import { generateTicketCode } from './ticketCode.js';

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

const SAMPLE_PASSENGERS = [
  'Ahsan Raza',
  'Zainab Tariq',
  'Bilal Ahmed',
  'Fatima Noor',
  'Usman Ghani',
  'Hira Siddiqui',
  'Hamza Khalid',
  'Ayesha Malik',
  'Saad Mahmood',
  'Mariam Javed',
  'Talha Farooq',
  'Sana Iqbal',
  'Omar Hayat',
  'Nadia Nawaz',
  'Faisal Qureshi',
  'Komal Butt',
  'Imran Sheikh',
  'Rabia Aslam',
  'Daniyal Mirza',
  'Mahnoor Khan',
];

async function seedSampleBookings(trips, targetCount = 75) {
  const passwordHash = await bcrypt.hash('pass1234', 10);
  const passengerUsers = await User.insertMany(
    SAMPLE_PASSENGERS.map((name, i) => ({
      username: `passenger${i + 1}`,
      passwordHash,
      role: 'user',
    }))
  );

  const tripSeatTotals = new Map(trips.map((t) => [t._id.toString(), 0]));
  const bookingDocs = [];

  for (let i = 0; i < passengerUsers.length && bookingDocs.length < targetCount; i += 1) {
    const user = passengerUsers[i];
    const fullName = SAMPLE_PASSENGERS[i];
    // Spread 4 bookings per passenger across distinct trips so each stays under the 5-booking cap
    for (let slot = 0; slot < 4 && bookingDocs.length < targetCount; slot += 1) {
      const trip = trips[(i * 3 + slot * 5) % trips.length];
      const tripKey = trip._id.toString();
      const usedSeats = tripSeatTotals.get(tripKey) || 0;
      const available = (trip.capacity ?? 40) - usedSeats;
      if (available <= 0) continue;

      const seats = Math.min(available, ((i + slot) % 3) + 1);
      tripSeatTotals.set(tripKey, usedSeats + seats);

      bookingDocs.push({
        userId: user._id,
        tripId: trip._id,
        passengerName: fullName,
        seats,
        ticketCode: generateTicketCode(),
      });
    }
  }

  const createdBookings = await Booking.insertMany(bookingDocs);

  await Promise.all(
    Array.from(tripSeatTotals.entries())
      .filter(([, count]) => count > 0)
      .map(([tripId, count]) => Trip.findByIdAndUpdate(tripId, { bookedSeats: count }))
  );

  return createdBookings;
}

export async function seedDatabase({ includeBookings = false } = {}) {
  await Promise.all([
    Booking.deleteMany({}),
    SavedTrip.deleteMany({}),
    Disruption.deleteMany({}),
    Trip.deleteMany({}),
    User.deleteMany({}),
  ]);

  const userDocs = await Promise.all(
    DEMO_USERS.map(async (u) => ({
      username: u.username,
      passwordHash: await bcrypt.hash(u.password, 10),
      role: u.role,
    }))
  );
  const createdUsers = await User.insertMany(userDocs);

  const { trips: parsedTrips, disruptions: parsedDisruptions, errors } = loadSampleDataset();
  if (errors.length > 0) {
    console.warn(`Sample dataset parser skipped ${errors.length} invalid row(s).`);
  }

  const createdTrips = await Trip.insertMany(parsedTrips);
  const createdDisruptions =
    parsedDisruptions.length > 0 ? await Disruption.insertMany(parsedDisruptions) : [];

  const createdBookings = includeBookings ? await seedSampleBookings(createdTrips, 75) : [];

  return {
    users: createdUsers,
    trips: createdTrips,
    disruptions: createdDisruptions,
    bookings: createdBookings,
  };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  connectDB()
    .then(async () => {
      const { users, trips, disruptions, bookings } = await seedDatabase({ includeBookings: true });
      console.log(
        `Seeded ${users.length} demo users, ${trips.length} trips, ${disruptions.length} disruptions, and ${bookings.length} sample bookings.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
