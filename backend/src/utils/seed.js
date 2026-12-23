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

export async function seedDatabase() {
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

  return { users: createdUsers, trips: createdTrips, disruptions: createdDisruptions };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  connectDB()
    .then(async () => {
      const { users, trips, disruptions } = await seedDatabase();
      console.log(
        `Seeded ${users.length} users (7 user + 1 admin), ${trips.length} trips, and ${disruptions.length} service disruption notices.`
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
