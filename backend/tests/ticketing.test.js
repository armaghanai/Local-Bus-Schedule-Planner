import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/index.js';
import { seedDatabase } from '../src/utils/seed.js';
import { Booking } from '../src/models/Booking.js';
import { Trip } from '../src/models/Trip.js';
import { TICKET_CODE_REGEX } from '../src/utils/ticketCode.js';

let mongod, server, baseUrl;

async function api(path, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
    body: body && JSON.stringify(body),
  });
  return {
    status: res.status,
    data: await res.json(),
    cookie: res.headers.get('set-cookie')?.split(';')[0],
  };
}

const login = async (username) =>
  (await api('/api/auth/login', { method: 'POST', body: { username, password: `${username}123` } })).cookie;

async function book(cookie) {
  const { data } = await api('/api/trips', { cookie });
  const res = await api('/api/bookings', {
    method: 'POST',
    cookie,
    body: { tripId: data.trips[0]._id, passengerName: 'Ali Khan', seats: 2 },
  });
  assert.equal(res.status, 201);
  return res.data.booking;
}

describe('Ticketing', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Booking.init();
    server = createApp().listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    server.close();
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await seedDatabase();
  });

  it('gives a booking a ticket code that survives an edit', async () => {
    const cookie = await login('test');
    const booking = await book(cookie);
    assert.match(booking.ticketCode, TICKET_CODE_REGEX);

    const edited = await api(`/api/bookings/${booking._id}`, {
      method: 'PUT',
      cookie,
      body: { passengerName: 'Ali Khan', seats: 3 },
    });
    assert.equal(edited.data.booking.ticketCode, booking.ticketCode);
  });

  it('lets the owner and admin verify, and hides the ticket from others', async () => {
    const owner = await login('test');
    const { ticketCode } = await book(owner);
    const url = `/api/tickets/${ticketCode}`;

    const mine = await api(url, { cookie: owner });
    assert.equal(mine.status, 200);
    assert.equal(mine.data.valid, true);
    assert.equal(mine.data.ticket.seats, 2);
    assert.equal((await api(url, { cookie: await login('admin') })).status, 200);
    assert.equal((await api(url, { cookie: await login('bob') })).status, 404);
    assert.equal((await api(url)).status, 401);
    assert.equal((await api('/api/tickets/nonsense', { cookie: owner })).status, 422);
  });

  it('refuses to cancel after departure and keeps the booking', async () => {
    const cookie = await login('test');
    const booking = await book(cookie);
    await Trip.updateOne({ _id: booking.trip._id }, { departureAt: new Date(Date.now() - 60000) });

    const res = await api(`/api/bookings/${booking._id}`, { method: 'DELETE', cookie });
    assert.equal(res.status, 409);
    assert.ok(await Booking.findById(booking._id));
  });

  it('releases seats only once when a booking is cancelled twice at once', async () => {
    const cookie = await login('test');
    const booking = await book(cookie);
    const cancel = () => api(`/api/bookings/${booking._id}`, { method: 'DELETE', cookie });

    const results = await Promise.all([cancel(), cancel()]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 404]);
    assert.equal((await Trip.findById(booking.trip._id)).bookedSeats, 0);
  });

  it('backfills a code for a booking made before this feature', async () => {
    const cookie = await login('test');
    const booking = await book(cookie);
    await Booking.updateOne({ _id: booking._id }, { $unset: { ticketCode: 1 } });

    const { data } = await api('/api/bookings', { cookie });
    assert.match(data.bookings[0].ticketCode, TICKET_CODE_REGEX);
  });
});
