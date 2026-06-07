import { Router } from 'express';
import * as ctrl from '../controllers/reminder.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { reminderSchema } from '../validators/event.validator';

const router = Router();

router.get('/', authenticate, ctrl.getReminders);
router.post('/', authenticate, validate(reminderSchema), ctrl.setReminder);
router.delete('/:id', authenticate, ctrl.deleteReminder);

export default router;
