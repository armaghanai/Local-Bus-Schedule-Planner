import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    enum: ['booking.create', 'booking.update', 'booking.cancel', 'trip.delete', 'trip.create'],
    required: true,
  },
  actor: { type: String, required: true },
  status: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now, immutable: true },
});

auditLogSchema.index({ createdAt: -1, _id: -1 });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
