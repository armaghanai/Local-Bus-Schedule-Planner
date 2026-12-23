import { Disruption } from '../models/Disruption.js';
import { createDisruptionSchema, updateDisruptionSchema } from '../utils/validators.js';
import { HttpError } from '../middleware/error.js';

const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 };

export async function listDisruptions(req, res, next) {
  try {
    const includeAll = req.query.all === 'true' && req.user?.role === 'admin';
    const filter = includeAll ? {} : { active: true };
    const items = await Disruption.find(filter).sort({ updatedAt: -1 }).lean();
    items.sort(
      (a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3)
    );
    return res.json({ disruptions: items });
  } catch (err) {
    return next(err);
  }
}

export async function createDisruption(req, res, next) {
  try {
    const data = createDisruptionSchema.parse(req.body);
    const disruption = await Disruption.create(data);
    return res.status(201).json({ disruption });
  } catch (err) {
    return next(err);
  }
}

export async function updateDisruption(req, res, next) {
  try {
    const data = updateDisruptionSchema.parse(req.body);
    const disruption = await Disruption.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!disruption) throw new HttpError(404, 'Service disruption notice not found.');
    return res.json({ disruption });
  } catch (err) {
    return next(err);
  }
}

export async function deleteDisruption(req, res, next) {
  try {
    const disruption = await Disruption.findByIdAndDelete(req.params.id);
    if (!disruption) throw new HttpError(404, 'Service disruption notice not found.');
    return res.json({ message: 'Disruption notice deleted.', id: disruption._id.toString() });
  } catch (err) {
    return next(err);
  }
}
