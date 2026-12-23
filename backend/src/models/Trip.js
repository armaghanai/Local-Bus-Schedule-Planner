import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    origin: {
      type: String,
      required: true,
      trim: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
    },
    // Stored as a real Date so we can filter upcoming vs departed trips cleanly
    departureAt: {
      type: Date,
      required: true,
      index: true,
    },
    durationMins: {
      type: Number,
      required: true,
      min: 15,
    },
    fare: {
      type: Number,
      required: true,
      min: 1,
    },
    fareNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    busType: {
      type: String,
      enum: ['Standard', 'Executive', 'Executive Plus'],
      required: true,
    },
    capacity: {
      type: Number,
      default: 40,
      min: 1,
      max: 100,
    },
    // Tracked atomically on the Trip document to prevent concurrent overbooking
    bookedSeats: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

tripSchema.index({ origin: 1, destination: 1, departureAt: 1 });

export const Trip = mongoose.model('Trip', tripSchema);
