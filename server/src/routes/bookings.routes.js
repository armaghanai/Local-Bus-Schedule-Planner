import { Router } from 'express';
import {
  createBooking,
  deleteBooking,
  listMyBookings,
  updateBooking,
} from '../controllers/bookings.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listMyBookings);
router.post('/', createBooking);
router.put('/:id', updateBooking);
router.delete('/:id', deleteBooking);

export default router;
