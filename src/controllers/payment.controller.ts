import { Request, Response } from 'express';
import { verifyPayment, verifyWebhookSignature } from '../services/paystack.service';
import { confirmTicketAfterPayment } from '../services/ticket.service';
import { createNotification } from '../services/notification.service';
import prisma from '../config/prisma';
import { ok, serverError } from '../utils/response';
import { env } from '../config/env';

export const paystackWebhook = async (req: Request, res: Response): Promise<void> => {
  const sig = req.headers['x-paystack-signature'] as string;
  if (!sig || !verifyWebhookSignature(req.body as Buffer, sig)) {
    res.status(400).json({ message: 'Invalid signature' });
    return;
  }

  const event = JSON.parse((req.body as Buffer).toString());
  res.status(200).json({ received: true });

  if (event.event === 'charge.success') {
    const { reference, amount, metadata } = event.data;
    const ticketId = metadata?.ticketId as string | undefined;
    if (!ticketId) return;
    try {
      await confirmTicketAfterPayment(ticketId, reference, amount / 100);
    } catch (e) {
      console.error('[Webhook] Failed to confirm ticket:', e);
    }
  }
};

export const paystackCallback = async (req: Request, res: Response): Promise<void> => {
  const reference = req.query.reference as string;
  if (!reference) {
    res.redirect(`${env.frontendUrl}/payment/failed`);
    return;
  }
  try {
    const transaction = await verifyPayment(reference);
    if (transaction.status === 'success') {
      const ticketId = transaction.metadata?.ticketId as string | undefined;
      if (ticketId) {
        try {
          await confirmTicketAfterPayment(ticketId, reference, transaction.amount / 100);
        } catch {
          // already confirmed via webhook
        }
      }
      res.redirect(`${env.frontendUrl}/payment/success?reference=${reference}`);
    } else {
      const ticketId = transaction.metadata?.ticketId as string | undefined;
      if (ticketId) {
        const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
        if (ticket) {
          await prisma.ticket.update({ where: { id: ticketId }, data: { paymentStatus: 'FAILED' } });
          await createNotification(ticket.userId, 'PAYMENT_FAILED', 'Payment Failed', 'Your ticket payment failed. Please try again.', { ticketId });
        }
      }
      res.redirect(`${env.frontendUrl}/payment/failed?reference=${reference}`);
    }
  } catch (e) {
    console.error('[Callback] Error:', e);
    res.redirect(`${env.frontendUrl}/payment/failed`);
  }
};
