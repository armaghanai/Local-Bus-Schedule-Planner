import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/index.js';
import { seedDatabase } from '../src/utils/seed.js';
import { parseSampleDataset } from '../src/utils/datasetParser.js';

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
  return res.cookie;
}

describe('Sample Dataset Parser', () => {
  it('parses valid trips and disruptions while collecting malformed rows cleanly', () => {
    const base = new Date(2026, 5, 10, 12, 0, 0);
    const result = parseSampleDataset(
      {
        trips: [
          {
            code: 'fm-99',
            dayOffset: 1,
            origin: 'Lahore',
            destination: 'Multan',
            departureTime: '08:30',
            durationMins: 240,
            fare: 1800,
            fareNote: '20kg luggage included',
            busType: 'Executive',
            capacity: 40,
          },
          {
            code: 'BAD',
            dayOffset: 1,
            origin: 'Lahore',
            destination: 'Lahore',
            departureTime: '08:30',
            durationMins: 240,
            fare: 1800,
            busType: 'Executive',
          },
        ],
        disruptions: [
          {
            title: 'Fog Advisory',
            route: 'Lahore → Multan',
            severity: 'warning',
            message: 'Expect 20 min delay.',
            active: true,
          },
        ],
      },
      base
    );

    assert.equal(result.trips.length, 1);
    assert.equal(result.trips[0].code, 'FM-99');
    assert.equal(result.trips[0].fareNote, '20kg luggage included');
    assert.equal(result.trips[0].departureAt.getHours(), 8);
    assert.equal(result.trips[0].departureAt.getMinutes(), 30);
    assert.equal(result.disruptions.length, 1);
    assert.equal(result.errors.length, 1);
  });
});

describe('Planner Features: Time Search, Fare Notes, Saved Trips & Disruptions', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    server = createApp().listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await mongoose.disconnect();
    await mongod.stop();
    server.close();
  });

  beforeEach(async () => {
    await seedDatabase();
  });

  it('filters trips by timeWindow and keyword q, and includes fareNote', async () => {
    const cookie = await loginAs('test', 'test123');

    const morningRes = await api('/api/trips?timeWindow=morning', { cookie });
    assert.equal(morningRes.status, 200);
    assert.ok(morningRes.data.trips.length > 0);
    for (const t of morningRes.data.trips) {
      const hour = new Date(t.departureAt).getHours();
      assert.ok(hour >= 5 && hour < 12, `Expected morning hour, got ${hour}`);
      assert.ok(typeof t.fareNote === 'string' && t.fareNote.length > 0);
    }

    const keywordRes = await api('/api/trips?q=student', { cookie });
    assert.equal(keywordRes.status, 200);
    assert.ok(keywordRes.data.trips.some((t) => t.fareNote.toLowerCase().includes('student')));
  });

  it('persists saved trips per user and removes them on unsave', async () => {
    const cookie = await loginAs('test', 'test123');
    const tripsRes = await api('/api/trips', { cookie });
    const targetTrip = tripsRes.data.trips[0];

    const saveRes = await api(`/api/saved-trips/${targetTrip._id}`, {
      method: 'POST',
      cookie,
    });
    assert.equal(saveRes.status, 201);
    assert.equal(saveRes.data.saved, true);

    const listRes = await api('/api/saved-trips', { cookie });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.savedTrips.length, 1);
    assert.equal(listRes.data.savedTrips[0]._id, targetTrip._id);

    const delRes = await api(`/api/saved-trips/${targetTrip._id}`, {
      method: 'DELETE',
      cookie,
    });
    assert.equal(delRes.status, 200);

    const afterRes = await api('/api/saved-trips', { cookie });
    assert.equal(afterRes.data.savedTrips.length, 0);
  });

  it('serves active service disruption notices and restricts management to admins', async () => {
    const userCookie = await loginAs('test', 'test123');
    const adminCookie = await loginAs('admin', 'admin123');

    const listRes = await api('/api/disruptions', { cookie: userCookie });
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.disruptions.length >= 3);

    const forbiddenRes = await api('/api/disruptions', {
      method: 'POST',
      cookie: userCookie,
      body: {
        title: 'Unauthorized Notice',
        route: 'Lahore → Multan',
        severity: 'info',
        message: 'Should be rejected.',
      },
    });
    assert.equal(forbiddenRes.status, 403);

    const createdRes = await api('/api/disruptions', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        title: 'Terminal Maintenance',
        route: 'Multan → Faisalabad',
        severity: 'warning',
        message: 'Bay 2 closed for 1 hour.',
      },
    });
    assert.equal(createdRes.status, 201);
    const id = createdRes.data.disruption._id;

    const patchRes = await api(`/api/disruptions/${id}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { active: false },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.disruption.active, false);

    const delRes = await api(`/api/disruptions/${id}`, {
      method: 'DELETE',
      cookie: adminCookie,
    });
    assert.equal(delRes.status, 200);
  });

  it('seeds 75 sample bookings when includeBookings is enabled', async () => {
    const result = await seedDatabase({ includeBookings: true });
    assert.equal(result.bookings.length, 75);
  });
});
