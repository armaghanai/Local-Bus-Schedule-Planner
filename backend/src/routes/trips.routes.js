import { Router } from 'express';
import {
  createTrip,
  deleteTrip,
  getTripManifest,
  listCities,
  listTrips,
} from '../controllers/trips.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { auditActivity } from '../middleware/audit.js';

const router = Router();

router.use(requireAuth);

router.get('/meta/cities', listCities);
router.get('/', listTrips);
router.post('/', requireRole('admin'), auditActivity('trip.create', { conflictsOnly: true }), createTrip);
router.get('/:id/manifest', requireRole('admin'), getTripManifest);
router.delete('/:id', requireRole('admin'), auditActivity('trip.delete'), deleteTrip);

export default router;
