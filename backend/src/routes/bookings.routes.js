import { Router } from 'express';
import {
  createBooking,
  deleteBooking,
  listMyBookings,
  updateBooking,
} from '../controllers/bookings.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { auditActivity } from '../middleware/audit.js';

const router = Router();

router.use(requireAuth);

router.get('/', listMyBookings);
router.post('/', auditActivity('booking.create'), createBooking);
router.put('/:id', auditActivity('booking.update'), updateBooking);
router.delete('/:id', auditActivity('booking.cancel'), deleteBooking);

export default router;
