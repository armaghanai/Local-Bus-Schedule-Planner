import { Router } from 'express';
import { verifyTicket } from '../controllers/tickets.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/:code', requireAuth, verifyTicket);

export default router;
