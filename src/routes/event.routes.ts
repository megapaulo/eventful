import { Router } from 'express';
import * as ctrl from '../controllers/event.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createEventSchema, updateEventSchema } from '../validators/event.validator';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Events
 *   description: Event management
 */

router.get('/', ctrl.getEvents);
router.get('/my', authenticate, requireRole('CREATOR'), ctrl.getMyEvents);
router.get('/:slug/share', ctrl.getShareLinks);
router.get('/:slug', ctrl.getEventBySlug);

router.post('/', authenticate, requireRole('CREATOR'), validate(createEventSchema), ctrl.createEvent);
router.patch('/:id', authenticate, requireRole('CREATOR'), validate(updateEventSchema), ctrl.updateEvent);
router.delete('/:id', authenticate, requireRole('CREATOR'), ctrl.deleteEvent);
router.get('/:id/attendees', authenticate, requireRole('CREATOR'), ctrl.getAttendees);

export default router;
