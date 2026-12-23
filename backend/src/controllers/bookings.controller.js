import { Booking } from '../models/Booking.js';
import { Trip } from '../models/Trip.js';
import { createBookingSchema, updateBookingSchema } from '../utils/validators.js';
import { HttpError } from '../middleware/error.js';
import { generateTicketCode } from '../utils/ticketCode.js';

export const MAX_ACTIVE_BOOKINGS = 5;

async function getBookedSeatsForTrip(tripId, excludeBookingId = null) {
  const match = { tripId };
  if (excludeBookingId) {
    match._id = { $ne: excludeBookingId };
  }
  const [row] = await Booking.aggregate([
    { $match: match },
    { $group: { _id: '$tripId', total: { $sum: '$seats' } } },
  ]);
  return row?.total || 0;
}

export async function listMyBookings(req, res, next) {
  try {
    const now = new Date();
    const bookings = await Booking.find({ userId: req.user.id })
      .populate('tripId')
      .lean();

    // Give older bookings a ticket code the first time they are listed
    await Promise.all(
      bookings
        .filter((b) => !b.ticketCode)
        .map(async (b) => {
          const updated = await Booking.findOneAndUpdate(
            { _id: b._id, ticketCode: null },
            { ticketCode: generateTicketCode(b.createdAt) },
            { new: true }
          );
          b.ticketCode = updated?.ticketCode ?? (await Booking.findById(b._id))?.ticketCode;
        })
    );

    // Exclude bookings for departed or deleted trips
    const active = bookings
      .filter((b) => b.tripId && new Date(b.tripId.departureAt) > now)
      .sort((a, b) => new Date(a.tripId.departureAt) - new Date(b.tripId.departureAt))
      .map((b) => ({
        _id: b._id,
        ticketCode: b.ticketCode,
        passengerName: b.passengerName,
        seats: b.seats,
        createdAt: b.createdAt,
        trip: b.tripId,
      }));

    return res.json({
      bookings: active,
      maxActiveBookings: MAX_ACTIVE_BOOKINGS,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createBooking(req, res, next) {
  try {
    const { tripId, passengerName, seats } = createBookingSchema.parse(req.body);
    const now = new Date();

    const trip = await Trip.findById(tripId);
    if (!trip) {
      throw new HttpError(404, 'Trip not found.');
    }
    if (trip.departureAt <= now) {
      throw new HttpError(409, 'This bus has already departed and cannot be booked.');
    }

    const existingForTrip = await Booking.findOne({ userId: req.user.id, tripId: trip._id });
    if (existingForTrip) {
      throw new HttpError(409, 'You have already booked this bus.');
    }

    // Count only non-departed bookings toward the 5-booking cap
    const userBookings = await Booking.find({ userId: req.user.id }).populate('tripId', 'departureAt');
    const activeCount = userBookings.filter(
      (b) => b.tripId && new Date(b.tripId.departureAt) > now
    ).length;

    if (activeCount >= MAX_ACTIVE_BOOKINGS) {
      throw new HttpError(
        409,
        `Active booking limit reached (${MAX_ACTIVE_BOOKINGS}). Cancel one before booking another.`
      );
    }

    const bookedSeats = await getBookedSeatsForTrip(trip._id);
    const remainingSeats = Math.max(0, (trip.capacity ?? 40) - bookedSeats);
    if (seats > remainingSeats) {
      throw new HttpError(
        409,
        remainingSeats === 0
          ? 'This bus is sold out.'
          : `Only ${remainingSeats} seat(s) remaining on this bus.`
      );
    }

    const booking = await Booking.create({
      userId: req.user.id,
      tripId: trip._id,
      passengerName,
      seats,
    });

    return res.status(201).json({
      booking: {
        _id: booking._id,
        ticketCode: booking.ticketCode,
        passengerName: booking.passengerName,
        seats: booking.seats,
        createdAt: booking.createdAt,
        trip,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateBooking(req, res, next) {
  try {
    const { passengerName, seats } = updateBookingSchema.parse(req.body);
    const now = new Date();

    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user.id });
    if (!booking) {
      throw new HttpError(404, 'Booking not found.');
    }

    const trip = await Trip.findById(booking.tripId);
    if (!trip) {
      throw new HttpError(404, 'Associated trip no longer exists.');
    }
    if (trip.departureAt <= now) {
      throw new HttpError(409, 'Departed bookings cannot be edited.');
    }

    const otherBooked = await getBookedSeatsForTrip(trip._id, booking._id);
    const available = Math.max(0, (trip.capacity ?? 40) - otherBooked);
    if (seats > available) {
      throw new HttpError(
        409,
        available === 0
          ? 'No seats remaining on this bus.'
          : `Only ${available} seat(s) available on this bus.`
      );
    }

    booking.passengerName = passengerName;
    booking.seats = seats;
    await booking.save();

    return res.json({
      booking: {
        _id: booking._id,
        ticketCode: booking.ticketCode,
        passengerName: booking.passengerName,
        seats: booking.seats,
        createdAt: booking.createdAt,
        trip,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteBooking(req, res, next) {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user.id });
    if (!booking) {
      throw new HttpError(404, 'Booking not found.');
    }

    const trip = await Trip.findById(booking.tripId);
    if (trip && trip.departureAt <= new Date()) {
      throw new HttpError(409, 'Departed bookings cannot be cancelled.');
    }

    await booking.deleteOne();

    return res.json({ message: 'Booking cancelled.', id: booking._id.toString() });
  } catch (err) {
    return next(err);
  }
}
