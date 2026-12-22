import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { AuditLog } from '../models/AuditLog.js';

const router = Router();

router.get('/', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const events = await AuditLog.find()
      .select('action actor status createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .limit(15)
      .lean();

    res.set('Cache-Control', 'no-store').json({ events });
  } catch (err) {
    next(err);
  }
});

export default router;
