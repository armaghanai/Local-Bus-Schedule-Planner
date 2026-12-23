import { Booking } from '../models/Booking.js';
import { HttpError } from '../middleware/error.js';
import { TICKET_CODE_REGEX } from '../utils/ticketCode.js';

// GET /api/tickets/:code  (the owner of the booking, or an admin checking passengers)
export async function verifyTicket(req, res, next) {
  try {
    const code = req.params.code.trim().toUpperCase();
    if (!TICKET_CODE_REGEX.test(code)) {
      throw new HttpError(422, 'Ticket code must look like FM-2026-8F3K2A.');
    }

    const filter = { ticketCode: code };
    if (req.user.role !== 'admin') filter.userId = req.user.id;

    const booking = await Booking.findOne(filter).populate('tripId').lean();
    // Same 404 for "does not exist" and "not yours", so codes cannot be probed
    if (!booking?.tripId) throw new HttpError(404, 'Ticket not found.');

    const trip = booking.tripId;
    return res.json({
      valid: trip.departureAt > new Date(),
      ticket: {
        ticketCode: booking.ticketCode,
        passengerName: booking.passengerName,
        seats: booking.seats,
        totalFare: booking.seats * trip.fare,
        busCode: trip.code,
        origin: trip.origin,
        destination: trip.destination,
        departureAt: trip.departureAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}
