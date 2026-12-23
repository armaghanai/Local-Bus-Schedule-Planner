import mongoose from 'mongoose';
import { generateTicketCode } from '../utils/ticketCode.js';

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
    },
    // Filled in automatically, so the booking controller never has to set it
    ticketCode: {
      type: String,
      default: () => generateTicketCode(),
    },
    passengerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    seats: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
    },
  },
  { timestamps: true }
);

// Prevent the same user from booking the same bus trip twice
bookingSchema.index({ userId: 1, tripId: 1 }, { unique: true });

// sparse: bookings made before this feature have no code yet
bookingSchema.index({ ticketCode: 1 }, { unique: true, sparse: true });

export const Booking = mongoose.model('Booking', bookingSchema);
