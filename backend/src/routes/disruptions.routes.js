import { Router } from 'express';
import {
  createDisruption,
  deleteDisruption,
  listDisruptions,
  updateDisruption,
} from '../controllers/disruptions.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', listDisruptions);
router.post('/', requireRole('admin'), createDisruption);
router.patch('/:id', requireRole('admin'), updateDisruption);
router.delete('/:id', requireRole('admin'), deleteDisruption);

export default router;
