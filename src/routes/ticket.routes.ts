import { Router } from 'express';
import * as ctrl from '../controllers/ticket.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Tickets
 *   description: Ticket purchase and management
 */

router.get('/my', authenticate, ctrl.getMyTickets);
router.get('/:id', authenticate, ctrl.getTicketById);
router.post('/events/:eventId', authenticate, requireRole('EVENTEE'), ctrl.purchaseTicket);
router.post('/scan', authenticate, requireRole('CREATOR'), ctrl.scanTicket);

export default router;
