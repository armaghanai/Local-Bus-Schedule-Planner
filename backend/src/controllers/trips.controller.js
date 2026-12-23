import { Trip } from '../models/Trip.js';
import { Booking } from '../models/Booking.js';
import { SavedTrip } from '../models/SavedTrip.js';
import { createTripSchema, tripQuerySchema } from '../utils/validators.js';
import { HttpError } from '../middleware/error.js';

function matchesTimeWindow(date, windowName) {
  if (!windowName) return true;
  const hour = new Date(date).getHours();
  if (windowName === 'morning') return hour >= 5 && hour < 12;
  if (windowName === 'afternoon') return hour >= 12 && hour < 17;
  if (windowName === 'evening') return hour >= 17 && hour < 21;
  if (windowName === 'night') return hour >= 21 || hour < 5;
  return true;
}

const SORT_MAP = {
  departure: { departureAt: 1 },
  fare: { fare: 1, departureAt: 1 },
  duration: { durationMins: 1, departureAt: 1 },
};

export async function listCities(_req, res, next) {
  try {
    const [origins, destinations, popularRoutes] = await Promise.all([
      Trip.distinct('origin'),
      Trip.distinct('destination'),
      Trip.aggregate([
        { $match: { departureAt: { $gt: new Date() } } },
        { $group: { _id: { origin: '$origin', destination: '$destination' }, count: { $sum: 1 } } },
        { $sort: { count: -1, '_id.origin': 1, '_id.destination': 1 } },
        { $limit: 4 },
        { $replaceWith: '$_id' },
      ]),
    ]);

    const cities = Array.from(new Set([...origins, ...destinations])).sort();
    return res.json({
      origins: origins.sort(),
      destinations: destinations.sort(),
      cities,
      popularRoutes,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listTrips(req, res, next) {
  try {
    const query = tripQuerySchema.parse(req.query);
    const filter = {};

    if (query.includePast !== 'true') {
      filter.departureAt = { $gt: new Date() };
    }

    if (query.origin) {
      filter.origin = query.origin;
    }
    if (query.destination) {
      filter.destination = query.destination;
    }
    if (query.busType) {
      filter.busType = query.busType;
    }
    if (query.date) {
      const start = new Date(`${query.date}T00:00:00`);
      const end = new Date(`${query.date}T23:59:59.999`);
      filter.departureAt = {
        ...(filter.departureAt || {}),
        $gte: start,
        $lte: end,
      };
    }

    if (query.q) {
      const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      filter.$or = [{ code: rx }, { origin: rx }, { destination: rx }, { fareNote: rx }];
    }

    const sortSpec = SORT_MAP[query.sort] || SORT_MAP.departure;
    const rawTrips = await Trip.find(filter).sort(sortSpec).lean();
    const trips = query.timeWindow
      ? rawTrips.filter((t) => matchesTimeWindow(t.departureAt, query.timeWindow))
      : rawTrips;

    const tripIds = trips.map((t) => t._id);
    const seatSums = await Booking.aggregate([
      { $match: { tripId: { $in: tripIds } } },
      { $group: { _id: '$tripId', bookedSeats: { $sum: '$seats' } } },
    ]);

    const bookedMap = new Map(seatSums.map((row) => [row._id.toString(), row.bookedSeats]));

    const enriched = trips.map((trip) => {
      const bookedSeats = bookedMap.get(trip._id.toString()) || 0;
      const capacity = trip.capacity ?? 40;
      return {
        ...trip,
        bookedSeats,
        remainingSeats: Math.max(0, capacity - bookedSeats),
      };
    });

    return res.json({ trips: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function createTrip(req, res, next) {
  try {
    const data = createTripSchema.parse(req.body);
    const trip = await Trip.create(data);
    return res.status(201).json({
      trip: {
        ...trip.toObject(),
        bookedSeats: 0,
        remainingSeats: trip.capacity,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getTripManifest(req, res, next) {
  try {
    const trip = await Trip.findById(req.params.id).select('_id').lean();
    if (!trip) throw new HttpError(404, 'Trip not found.');

    const passengers = await Booking.find({ tripId: trip._id })
      .select('passengerName seats ticketCode')
      .sort({ passengerName: 1, _id: 1 })
      .lean();

    return res.set('Cache-Control', 'no-store').json({ passengers });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await Trip.findByIdAndDelete(req.params.id);
    if (!trip) {
      throw new HttpError(404, 'Trip not found.');
    }

    await Promise.all([
      Booking.deleteMany({ tripId: trip._id }),
      SavedTrip.deleteMany({ tripId: trip._id }),
    ]);
    return res.json({ message: 'Trip deleted.', id: trip._id.toString() });
  } catch (err) {
    return next(err);
  }
}

export async function adminSummary(_req, res, next) {
  try {
    const [trips, bookingsByTrip] = await Promise.all([
      Trip.find().lean(),
      Booking.aggregate([
        { $group: { _id: '$tripId', bookedSeats: { $sum: '$seats' } } },
      ]),
    ]);

    const bookedMap = new Map(bookingsByTrip.map((b) => [b._id.toString(), b.bookedSeats]));
    const routeMap = new Map();
    let soldOutTrips = 0;

    for (const trip of trips) {
      const key = `${trip.origin} → ${trip.destination}`;
      const booked = bookedMap.get(trip._id.toString()) || 0;
      const cap = trip.capacity ?? 40;
      const revenue = booked * trip.fare;
      if (booked >= cap) soldOutTrips += 1;

      if (!routeMap.has(key)) {
        routeMap.set(key, {
          route: key,
          origin: trip.origin,
          destination: trip.destination,
          tripCount: 0,
          totalCapacity: 0,
          bookedSeats: 0,
          estimatedRevenue: 0,
        });
      }

      const entry = routeMap.get(key);
      entry.tripCount += 1;
      entry.totalCapacity += cap;
      entry.bookedSeats += booked;
      entry.estimatedRevenue += revenue;
    }

    const routes = Array.from(routeMap.values())
      .map((r) => ({
        ...r,
        occupancyPct:
          r.totalCapacity > 0 ? Math.round((r.bookedSeats / r.totalCapacity) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.estimatedRevenue - a.estimatedRevenue || a.route.localeCompare(b.route));

    const totals = routes.reduce(
      (acc, r) => ({
        totalTrips: acc.totalTrips + r.tripCount,
        totalCapacity: acc.totalCapacity + r.totalCapacity,
        totalBookedSeats: acc.totalBookedSeats + r.bookedSeats,
        totalRevenue: acc.totalRevenue + r.estimatedRevenue,
      }),
      { totalTrips: 0, totalCapacity: 0, totalBookedSeats: 0, totalRevenue: 0 }
    );

    return res.json({ routes, totals: { ...totals, soldOutTrips } });
  } catch (err) {
    return next(err);
  }
}
