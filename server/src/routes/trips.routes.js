import { Router } from 'express';
import {
  createTrip,
  deleteTrip,
  listCities,
  listTrips,
} from '../controllers/trips.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/meta/cities', listCities);
router.get('/', listTrips);
router.post('/', requireRole('admin'), createTrip);
router.delete('/:id', requireRole('admin'), deleteTrip);

export default router;
