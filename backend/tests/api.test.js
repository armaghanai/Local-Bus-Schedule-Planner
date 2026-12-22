import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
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

it('sets security headers and limits repeated sign-in attempts', async () => {
  const securityServer = createApp().listen(0);
  const origin = `http://127.0.0.1:${securityServer.address().port}`;
  const invalidPost = { method: 'POST' };
  try {
    const health = await fetch(`${origin}/api/health`);
    assert.equal(health.status, 200);
    assert.match(health.headers.get('content-security-policy'), /script-src 'self'/);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('x-powered-by'), null);

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const res = await fetch(`${origin}/api/auth/login`, invalidPost);
      assert.equal(res.status, 422);
      await res.json();
    }
    const limited = await fetch(`${origin}/api/auth/login`, invalidPost);
    assert.equal(limited.status, 429);
    assert.match(limited.headers.get('ratelimit-policy'), /q=30/);
    assert.ok(Number(limited.headers.get('retry-after')) > 0);
    assert.equal((await limited.json()).error, 'Too many sign-in attempts. Please try again later.');

    assert.equal((await fetch(`${origin}/api/auth/register`, invalidPost)).status, 422);
    assert.equal((await fetch(`${origin}/api/health`)).status, 200);
  } finally {
    securityServer.close();
  }
});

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

  it('shows recent booking activity, conflicts, and trip deletions to admins only', async () => {
    const userCookie = await loginAs('test', 'test123');
    const adminCookie = await loginAs('admin', 'admin123');
    const trip = await Trip.findOne({ code: 'FM-04' });
    const bookingBody = { tripId: trip._id, passengerName: 'Ali Khan', seats: 1 };
    const book = () => api('/api/bookings', { method: 'POST', cookie: userCookie, body: bookingBody });

    assert.equal((await api('/api/audit')).status, 401);
    assert.equal((await api('/api/audit', { cookie: userCookie })).status, 403);
    assert.deepEqual((await api('/api/audit', { cookie: adminCookie })).data.events, []);

    const created = await book();
    assert.equal(created.status, 201);
    assert.equal((await book()).status, 409);

    const bookingPath = `/api/bookings/${created.data.booking._id}`;
    const updated = await api(bookingPath, {
      method: 'PUT',
      cookie: userCookie,
      body: { passengerName: 'Ali Khan', seats: 2 },
    });
    assert.equal(updated.status, 200);
    assert.equal((await api(bookingPath, { method: 'DELETE', cookie: userCookie })).status, 200);
    assert.equal((await api(`/api/trips/${trip._id}`, { method: 'DELETE', cookie: adminCookie })).status, 200);

    let events = [];
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const response = await api('/api/audit', { cookie: adminCookie });
      assert.equal(response.status, 200);
      events = response.data.events;
      if (events.length >= 5) break;
      await delay(50);
    }

    assert.deepEqual(events.map((event) => `${event.actor} ${event.action} ${event.status}`).sort(), [
      'admin trip.delete 200',
      'test booking.cancel 200',
      'test booking.create 201',
      'test booking.create 409',
      'test booking.update 200',
    ]);
    assert.deepEqual(events.map((event) => event.createdAt), events.map((event) => event.createdAt).sort().reverse());
    assert.deepEqual(Object.keys(events[0]).sort(), ['_id', 'action', 'actor', 'createdAt', 'status']);
  });

  it('returns popular upcoming routes and filters trips by route and bus class', async () => {
    const cookie = await loginAs('test', 'test123');
    const { status, data } = await api('/api/trips/meta/cities', { cookie });
    assert.equal(status, 200);
    assert.deepEqual(data.popularRoutes[0], { origin: 'Lahore', destination: 'Karachi' });
    assert.equal(data.popularRoutes.length, 4);

    const filtered = await api('/api/trips?origin=Lahore&destination=Karachi&busType=Executive+Plus', { cookie });
    assert.equal(filtered.status, 200);
    assert.deepEqual(filtered.data.trips.map((trip) => trip.code), ['FM-08']);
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

  it('restricts manifests to admins and includes current and legacy bookings', async () => {
    const userCookie = await loginAs('test', 'test123');
    const adminCookie = await loginAs('admin', 'admin123');
    const trip = await Trip.findOne({ code: 'FM-04' });
    const path = `/api/trips/${trip._id}/manifest`;

    assert.equal((await api(path)).status, 401);
    assert.equal((await api(path, { cookie: userCookie })).status, 403);
    assert.equal((await api('/api/trips/invalid/manifest', { cookie: adminCookie })).status, 400);
    assert.equal((await api(`/api/trips/${new mongoose.Types.ObjectId()}/manifest`, { cookie: adminCookie })).status, 404);
    assert.deepEqual((await api(path, { cookie: adminCookie })).data.passengers, []);

    const bookings = await Booking.create([
      { tripId: trip._id, userId: new mongoose.Types.ObjectId(), passengerName: 'Ali Khan', seats: 2 },
      { tripId: trip._id, userId: new mongoose.Types.ObjectId(), passengerName: 'Sara Khan', seats: 1 },
    ]);
    await Booking.collection.updateOne({ _id: bookings[0]._id }, { $set: { ticketCode: 'FM-TEST-123' } });
    await Booking.collection.updateOne({ _id: bookings[1]._id }, { $unset: { ticketCode: '' } });

    const manifest = await api(path, { cookie: adminCookie });
    assert.equal(manifest.status, 200);
    assert.deepEqual(manifest.data.passengers, [
      { _id: bookings[0]._id.toString(), passengerName: 'Ali Khan', seats: 2, ticketCode: 'FM-TEST-123' },
      { _id: bookings[1]._id.toString(), passengerName: 'Sara Khan', seats: 1 },
    ]);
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

    const booked = await api('/api/bookings', {
      method: 'POST',
      cookie: userCookie,
      body: { tripId: createdTrip.data.trip._id, passengerName: 'Grace', seats: 2 },
    });
    assert.equal(booked.status, 201);

    const summary = await api('/api/admin/summary', { cookie: adminCookie });
    assert.equal(summary.status, 200);
    assert.equal(summary.data.totals.soldOutTrips, 1);
    const route = summary.data.routes.find((entry) => entry.destination === 'Islamabad');
    assert.equal(route.occupancyPct, 100);
  });
});
