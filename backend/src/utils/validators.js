import { z } from 'zod';

// Letters, spaces, periods, hyphens, and apostrophes only for passenger names
export const PASSENGER_NAME_REGEX = /^[A-Za-z\s.'-]{2,80}$/;

export const loginSchema = z.object({
  username: z.string().trim().min(2, 'Username is required').max(30),
  password: z.string().min(4, 'Password must be at least 4 characters').max(100),
});

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(/^[a-z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
});

export const createBookingSchema = z.object({
  tripId: z.string().trim().min(1, 'Trip ID is required'),
  passengerName: z
    .string()
    .trim()
    .regex(PASSENGER_NAME_REGEX, 'Enter a valid passenger name (2-80 letters)'),
  seats: z.coerce
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Book at least 1 seat')
    .max(4, 'You can book at most 4 seats per bus'),
});

export const updateBookingSchema = z.object({
  passengerName: z
    .string()
    .trim()
    .regex(PASSENGER_NAME_REGEX, 'Enter a valid passenger name (2-80 letters)'),
  seats: z.coerce
    .number()
    .int('Seats must be a whole number')
    .min(1, 'Book at least 1 seat')
    .max(4, 'You can book at most 4 seats per bus'),
});

export const createTripSchema = z
  .object({
    code: z.string().trim().toUpperCase().min(3, 'Bus code is too short').max(16),
    origin: z.string().trim().min(2, 'Origin city is required').max(50),
    destination: z.string().trim().min(2, 'Destination city is required').max(50),
    departureAt: z.coerce.date({ invalid_type_error: 'Valid departure date/time is required' }),
    durationMins: z.coerce.number().int().min(15, 'Duration must be at least 15 mins').max(3000),
    fare: z.coerce.number().min(50, 'Fare must be at least 50').max(100000),
    fareNote: z.string().trim().max(200, 'Fare note cannot exceed 200 characters').optional().default(''),
    busType: z.enum(['Standard', 'Executive', 'Executive Plus']),
    capacity: z.coerce.number().int().min(1).max(100).default(40),
  })
  .refine((data) => data.origin.toLowerCase() !== data.destination.toLowerCase(), {
    message: 'Origin and destination cannot be the same city',
    path: ['destination'],
  });

export const tripQuerySchema = z.object({
  origin: z.string().trim().optional(),
  destination: z.string().trim().optional(),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional(),
  timeWindow: z.enum(['morning', 'afternoon', 'evening', 'night']).optional(),
  q: z.string().trim().max(60).optional(),
  busType: z.enum(['Standard', 'Executive', 'Executive Plus']).optional(),
  sort: z.enum(['departure', 'fare', 'duration']).default('departure'),
  includePast: z.enum(['true', 'false']).optional(),
});

export const createDisruptionSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  route: z.string().trim().min(3, 'Affected route is required').max(100),
  severity: z.enum(['info', 'warning', 'critical']).default('warning'),
  message: z.string().trim().min(5, 'Notice message is required').max(400),
  active: z.boolean().optional().default(true),
});

export const updateDisruptionSchema = z.object({
  active: z.boolean().optional(),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
  message: z.string().trim().min(5).max(400).optional(),
});
