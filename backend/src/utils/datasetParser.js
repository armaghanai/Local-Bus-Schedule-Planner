import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DATASET_PATH = path.resolve(__dirname, '../data/sample-dataset.json');

const rawTripSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(16),
  dayOffset: z.coerce.number().int(),
  origin: z.string().trim().min(2).max(50),
  destination: z.string().trim().min(2).max(50),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/, 'departureTime must be HH:MM'),
  durationMins: z.coerce.number().int().min(15).max(3000),
  fare: z.coerce.number().min(50).max(100000),
  fareNote: z.string().trim().max(200).optional().default(''),
  busType: z.enum(['Standard', 'Executive', 'Executive Plus']),
  capacity: z.coerce.number().int().min(1).max(100).default(40),
});

const rawDisruptionSchema = z.object({
  title: z.string().trim().min(3).max(120),
  route: z.string().trim().min(3).max(100),
  severity: z.enum(['info', 'warning', 'critical']).default('warning'),
  message: z.string().trim().min(5).max(400),
  active: z.boolean().default(true),
});

/**
 * Build a local Date relative to `now` at `HH:MM`.
 */
export function resolveRelativeDate(dayOffset, timeStr, baseDate = new Date()) {
  const [hours, mins] = timeStr.split(':').map(Number);
  const d = new Date(baseDate);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hours, mins, 0, 0);
  return d;
}

/**
 * Parse and validate the supplied JSON sample dataset into normalized Trip and Disruption records.
 * Malformed rows are collected in `errors` rather than crashing the whole import.
 */
export function parseSampleDataset(rawJson, baseDate = new Date()) {
  const data = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
  if (!data || typeof data !== 'object') {
    throw new Error('Sample dataset must be a JSON object.');
  }

  const trips = [];
  const disruptions = [];
  const errors = [];

  const rawTrips = Array.isArray(data.trips) ? data.trips : [];
  rawTrips.forEach((row, index) => {
    const parsed = rawTripSchema.safeParse(row);
    if (!parsed.success) {
      errors.push({ section: 'trips', index, issues: parsed.error.issues });
      return;
    }
    const t = parsed.data;
    if (t.origin.toLowerCase() === t.destination.toLowerCase()) {
      errors.push({ section: 'trips', index, issues: [{ message: 'Origin equals destination' }] });
      return;
    }
    trips.push({
      code: t.code,
      origin: t.origin,
      destination: t.destination,
      departureAt: resolveRelativeDate(t.dayOffset, t.departureTime, baseDate),
      durationMins: t.durationMins,
      fare: t.fare,
      fareNote: t.fareNote,
      busType: t.busType,
      capacity: t.capacity,
    });
  });

  const rawDisruptions = Array.isArray(data.disruptions) ? data.disruptions : [];
  rawDisruptions.forEach((row, index) => {
    const parsed = rawDisruptionSchema.safeParse(row);
    if (!parsed.success) {
      errors.push({ section: 'disruptions', index, issues: parsed.error.issues });
      return;
    }
    disruptions.push(parsed.data);
  });

  return {
    metadata: data.metadata || {},
    trips,
    disruptions,
    errors,
  };
}

export function loadSampleDataset(filePath = DEFAULT_DATASET_PATH, baseDate = new Date()) {
  const raw = fs.readFileSync(filePath, 'utf8');
  return parseSampleDataset(raw, baseDate);
}
