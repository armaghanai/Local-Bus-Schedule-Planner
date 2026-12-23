import { Router } from 'express';
import { listSavedTrips, saveTrip, unsaveTrip } from '../controllers/savedTrips.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listSavedTrips);
router.post('/:tripId', saveTrip);
router.delete('/:tripId', unsaveTrip);

export default router;
