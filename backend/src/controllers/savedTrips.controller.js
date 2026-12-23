import { SavedTrip } from '../models/SavedTrip.js';
import { Trip } from '../models/Trip.js';
import { Booking } from '../models/Booking.js';
import { HttpError } from '../middleware/error.js';

export async function listSavedTrips(req, res, next) {
  try {
    const saved = await SavedTrip.find({ userId: req.user.id })
      .populate('tripId')
      .sort({ createdAt: -1 })
      .lean();

    const validTrips = saved.map((s) => s.tripId).filter(Boolean);
    const tripIds = validTrips.map((t) => t._id);

    const seatSums =
      tripIds.length > 0
        ? await Booking.aggregate([
            { $match: { tripId: { $in: tripIds } } },
            { $group: { _id: '$tripId', bookedSeats: { $sum: '$seats' } } },
          ])
        : [];

    const bookedMap = new Map(seatSums.map((r) => [r._id.toString(), r.bookedSeats]));

    const trips = validTrips.map((trip) => {
      const bookedSeats = bookedMap.get(trip._id.toString()) || 0;
      const capacity = trip.capacity ?? 40;
      return {
        ...trip,
        bookedSeats,
        remainingSeats: Math.max(0, capacity - bookedSeats),
      };
    });

    return res.json({
      savedTrips: trips,
      savedTripIds: trips.map((t) => t._id.toString()),
    });
  } catch (err) {
    return next(err);
  }
}

export async function saveTrip(req, res, next) {
  try {
    const trip = await Trip.findById(req.params.tripId).select('_id').lean();
    if (!trip) throw new HttpError(404, 'Trip not found.');

    await SavedTrip.findOneAndUpdate(
      { userId: req.user.id, tripId: trip._id },
      { userId: req.user.id, tripId: trip._id },
      { upsert: true, new: true }
    );

    return res.status(201).json({ saved: true, tripId: trip._id.toString() });
  } catch (err) {
    return next(err);
  }
}

export async function unsaveTrip(req, res, next) {
  try {
    await SavedTrip.deleteOne({ userId: req.user.id, tripId: req.params.tripId });
    return res.json({ saved: false, tripId: req.params.tripId });
  } catch (err) {
    return next(err);
  }
}
