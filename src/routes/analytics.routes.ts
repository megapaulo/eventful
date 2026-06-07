import { Router } from 'express';
import * as ctrl from '../controllers/analytics.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.get('/overview', authenticate, requireRole('CREATOR'), ctrl.getOverview);
router.get('/events/:eventId', authenticate, requireRole('CREATOR'), ctrl.getEventAnalytics);
router.get('/payments', authenticate, requireRole('CREATOR'), ctrl.getPayments);

export default router;
