import mongoose from 'mongoose';

const disruptionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    route: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'warning',
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const Disruption = mongoose.model('Disruption', disruptionSchema);
