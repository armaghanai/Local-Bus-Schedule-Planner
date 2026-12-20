import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const first = err.errors[0];
    return res.status(422).json({
      error: first?.message || 'Validation failed',
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }

  // Mongo duplicate key (e.g., duplicate username, trip code, or userId+tripId booking)
  if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    if (fields.includes('userId') && fields.includes('tripId')) {
      return res.status(409).json({ error: 'You have already booked this bus.' });
    }
    if (fields.includes('username')) {
      return res.status(409).json({ error: 'Username is already taken.' });
    }
    if (fields.includes('code')) {
      return res.status(409).json({ error: 'A trip with this bus code already exists.' });
    }
    return res.status(409).json({ error: 'Duplicate record conflict.' });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format.' });
  }

  if (err instanceof HttpError || err?.status) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Internal server error' });
}
