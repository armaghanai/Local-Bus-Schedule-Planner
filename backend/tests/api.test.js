import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/index.js';
import { seedDatabase } from '../src/utils/seed.js';
import { Trip } from '../src/models/Trip.js';
import { Booking } from '../src/models/Booking.js';

let mongod;
let server;
let baseUrl;

async function api(path, { method = 'GET', body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  const setCookie = res.headers.get('set-cookie');
  return { status: res.status, data, cookie: setCookie ? setCookie.split(';')[0] : null };
}

async function loginAs(username, password) {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: { username, password },
  });
  assert.equal(res.status, 200);
  assert.ok(res.cookie, 'Expected HttpOnly auth cookie');
  return res.cookie;
}

describe('Assignment 3 API verification', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const app = createApp();
    server = app.listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  beforeEach(async () => {
    await seedDatabase();
  });

  it('1. Rejects unauthenticated requests to /api/trips and /api/bookings with 401', async () => {
    const tripsRes = await api('/api/trips');
    const bookingsRes = await api('/api/bookings');
    assert.equal(tripsRes.status, 401);
    assert.equal(bookingsRes.status, 401);
  });

  it('2. Returns 422 when seats > 4 or passengerName is empty', async () => {
    const cookie = await loginAs('test', 'test123');
    const { data: tripsData } = await api('/api/trips', { cookie });
    const tripId = tripsData.trips[0]._id;

    const badSeats = await api('/api/bookings', {
      method: 'POST',
      cookie,
      body: { tripId, passengerName: 'Ali Khan', seats: 5 },
    });
    assert.equal(badSeats.status, 422);

    const emptyName = await api('/api/bookings', {
      method: 'POST',
      cookie,
      body: { tripId, passengerName: '   ', seats: 2 },
    });
    assert.equal(emptyName.status, 422);
  });

  it('3. Rejects duplicate booking for the same user and trip with 409', async () => {
    const cookie = await loginAs('test', 'test123');
    const { data: tripsData } = await api('/api/trips', { cookie });
    const tripId = tripsData.trips[0]._id;

    const first = await api('/api/bookings', {
      method: 'POST',
      cookie,
      body: { tripId, passengerName: 'Ali Khan', seats: 2 },
    });
    assert.equal(first.status, 201);

    const duplicate = await api('/api/bookings', {
      method: 'POST',
      cookie,
      body: { tripId, passengerName: 'Ali Khan', seats: 1 },
    });
    assert.equal(duplicate.status, 409);
  });

  it('4. Rejects a 6th active booking for the same user with 409', async () => {
    const cookie = await loginAs('bob', 'bob123');
    const { data: tripsData } = await api('/api/trips', { cookie });
    assert.ok(tripsData.trips.length >= 6);

    for (let i = 0; i < 5; i += 1) {
      const res = await api('/api/bookings', {
        method: 'POST',
        cookie,
        body: {
          tripId: tripsData.trips[i]._id,
          passengerName: 'Bob Passenger',
          seats: 1,
        },
      });
      assert.equal(res.status, 201);
    }

    const sixth = await api('/api/bookings', {
      method: 'POST',
      cookie,
      body: {
        tripId: tripsData.trips[5]._id,
        passengerName: 'Bob Passenger',
        seats: 1,
      },
    });
    assert.equal(sixth.status, 409);
  });

  it('5. Rejects booking or editing a departed trip with 409', async () => {
    const cookie = await loginAs('carol', 'carol123');
    const pastTrip = await Trip.findOne({ departureAt: { $lt: new Date() } });
    assert.ok(pastTrip, 'Expected at least one seeded departed trip');

    const bookPast = await api('/api/bookings', {
      method: 'POST',
      cookie,
      body: { tripId: pastTrip._id.toString(), passengerName: 'Carol', seats: 1 },
    });
    assert.equal(bookPast.status, 409);

    // Also verify PUT on an existing booking whose trip has since departed returns 409
    const me = await api('/api/auth/me', { cookie });
    const legacyBooking = await Booking.create({
      userId: me.data.user.id,
      tripId: pastTrip._id,
      passengerName: 'Carol',
      seats: 1,
    });

    const editPast = await api(`/api/bookings/${legacyBooking._id}`, {
      method: 'PUT',
      cookie,
      body: { passengerName: 'Carol Updated', seats: 2 },
    });
    assert.equal(editPast.status, 409);
  });

  it('6. Returns 404 when User B tries to edit or delete User A booking', async () => {
    const cookieA = await loginAs('dave', 'dave123');
    const cookieB = await loginAs('erin', 'erin123');

    const { data: tripsData } = await api('/api/trips', { cookie: cookieA });
    const created = await api('/api/bookings', {
      method: 'POST',
      cookie: cookieA,
      body: {
        tripId: tripsData.trips[0]._id,
        passengerName: 'Dave',
        seats: 2,
      },
    });
    assert.equal(created.status, 201);
    const bookingId = created.data.booking._id;

    const putAsB = await api(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      cookie: cookieB,
      body: { passengerName: 'Erin', seats: 1 },
    });
    assert.equal(putAsB.status, 404);

    const delAsB = await api(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
      cookie: cookieB,
    });
    assert.equal(delAsB.status, 404);
  });

  it('7. Returns 403 when a standard user calls admin endpoints, and 200/201 for admin', async () => {
    const userCookie = await loginAs('frank', 'frank123');
    const adminCookie = await loginAs('admin', 'admin123');

    const userCreateTrip = await api('/api/trips', {
      method: 'POST',
      cookie: userCookie,
      body: {
        code: 'FM-99',
        origin: 'Lahore',
        destination: 'Multan',
        departureAt: new Date(Date.now() + 86400000).toISOString(),
        durationMins: 240,
        fare: 1800,
        busType: 'Executive',
      },
    });
    assert.equal(userCreateTrip.status, 403);

    const userSummary = await api('/api/admin/summary', { cookie: userCookie });
    assert.equal(userSummary.status, 403);

    const adminCreateTrip = await api('/api/trips', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        code: 'FM-99',
        origin: 'Lahore',
        destination: 'Multan',
        departureAt: new Date(Date.now() + 86400000).toISOString(),
        durationMins: 240,
        fare: 1800,
        busType: 'Executive',
      },
    });
    assert.equal(adminCreateTrip.status, 201);

    const adminSummary = await api('/api/admin/summary', { cookie: adminCookie });
    assert.equal(adminSummary.status, 200);
    assert.ok(Array.isArray(adminSummary.data.routes));
  });

  it('8. Rejects booking more seats than remainingSeats with 409', async () => {
    const adminCookie = await loginAs('admin', 'admin123');
    const userCookie = await loginAs('grace', 'grace123');

    const createdTrip = await api('/api/trips', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        code: 'FM-CAP',
        origin: 'Lahore',
        destination: 'Islamabad',
        departureAt: new Date(Date.now() + 86400000).toISOString(),
        durationMins: 270,
        fare: 2000,
        busType: 'Standard',
        capacity: 2,
      },
    });
    assert.equal(createdTrip.status, 201);

    const tooMany = await api('/api/bookings', {
      method: 'POST',
      cookie: userCookie,
      body: {
        tripId: createdTrip.data.trip._id,
        passengerName: 'Grace',
        seats: 3,
      },
    });
    assert.equal(tooMany.status, 409);
    assert.equal(tooMany.data.code, 'SEAT_CONFLICT');
  });

  it('9. Prevents concurrent overbooking when two users book the final seats simultaneously', async () => {
    const adminCookie = await loginAs('admin', 'admin123');
    const userACookie = await loginAs('bob', 'bob123');
    const userBCookie = await loginAs('carol', 'carol123');

    const createdTrip = await api('/api/trips', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        code: 'FM-RACE',
        origin: 'Rawalpindi',
        destination: 'Lahore',
        departureAt: new Date(Date.now() + 86400000).toISOString(),
        durationMins: 260,
        fare: 2100,
        busType: 'Executive',
        capacity: 3,
      },
    });
    assert.equal(createdTrip.status, 201);
    const tripId = createdTrip.data.trip._id;

    // Both users try to book 2 seats at the same time on a 3-seat bus
    const [resA, resB] = await Promise.all([
      api('/api/bookings', {
        method: 'POST',
        cookie: userACookie,
        body: { tripId, passengerName: 'Bob Racer', seats: 2 },
      }),
      api('/api/bookings', {
        method: 'POST',
        cookie: userBCookie,
        body: { tripId, passengerName: 'Carol Racer', seats: 2 },
      }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const loser = resA.status === 409 ? resA : resB;
    assert.equal(loser.data.code, 'SEAT_CONFLICT');
    assert.equal(loser.data.remainingSeats, 1);

    const updatedTrip = await Trip.findById(tripId).lean();
    assert.equal(updatedTrip.bookedSeats, 2);
  });
});
