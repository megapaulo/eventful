import { Router } from 'express';
import * as ctrl from '../controllers/payment.controller';

const router = Router();

router.post('/webhook', ctrl.paystackWebhook);
router.get('/callback', ctrl.paystackCallback);

export default router;
