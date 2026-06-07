import { v4 as uuidv4 } from 'uuid';
import prisma from '../config/prisma';
import { generateQRCode, verifyQRPayload } from './qr.service';
import { initializePayment } from './paystack.service';
import { createNotification } from './notification.service';
import { sendMail, ticketConfirmedEmailHtml } from './email.service';
import { env } from '../config/env';
import { parsePagination, buildMeta } from '../utils/pagination';

export const purchaseTicket = async (userId: string, eventId: string) => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw { status: 404, message: 'Event not found' };
  if (event.status !== 'PUBLISHED') throw { status: 400, message: 'Event is not available' };

  const soldCount = await prisma.ticket.count({
    where: { eventId, status: { in: ['CONFIRMED', 'SCANNED'] } },
  });
  if (soldCount >= event.capacity) throw { status: 400, message: 'Event is sold out' };

  const existing = await prisma.ticket.findFirst({
    where: { userId, eventId, status: { in: ['CONFIRMED', 'PENDING', 'SCANNED'] } },
  });
  if (existing) throw { status: 409, message: 'You already have a ticket for this event' };

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw { status: 404, message: 'User not found' };

  if (event.price === 0) {
    const { qrCode, qrPayload } = await generateQRCode({ ticketId: '', eventId, userId, issuedAt: Date.now() });
    const ticket = await prisma.ticket.create({
      data: { userId, eventId, status: 'CONFIRMED', qrCode, qrPayload, paymentStatus: 'SUCCESS', amountPaid: 0 },
    });
    const { qrCode: qr2, qrPayload: qp2 } = await generateQRCode({ ticketId: ticket.id, eventId, userId, issuedAt: Date.now() });
    await prisma.ticket.update({ where: { id: ticket.id }, data: { qrCode: qr2, qrPayload: qp2 } });

    await createNotification(userId, 'TICKET_CONFIRMED', 'Ticket Confirmed', `Your ticket for ${event.title} is confirmed!`, { ticketId: ticket.id });
    sendMail(user.email, `Ticket Confirmed: ${event.title}`, ticketConfirmedEmailHtml(user.name, event.title, qr2)).catch(() => {});
    return { ticket: { ...ticket, qrCode: qr2, qrPayload: qp2 }, type: 'free' };
  }

  const reference = `EVT-${uuidv4().replace(/-/g, '').toUpperCase().slice(0, 16)}`;
  const ticket = await prisma.ticket.create({
    data: { userId, eventId, status: 'PENDING', paymentStatus: 'PENDING', paymentRef: reference },
  });

  const payment = await initializePayment(
    user.email,
    event.price,
    reference,
    { ticketId: ticket.id, eventId, userId },
    `${env.appUrl}/api/payments/callback?reference=${reference}`,
  );
  return { ticket, payment, type: 'paid' };
};

export const confirmTicketAfterPayment = async (ticketId: string, reference: string, amountPaid: number) => {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }, include: { user: true, event: true } });
  if (!ticket) throw { status: 404, message: 'Ticket not found' };

  const { qrCode, qrPayload } = await generateQRCode({
    ticketId,
    eventId: ticket.eventId,
    userId: ticket.userId,
    issuedAt: Date.now(),
  });

  await prisma.ticket.update({
    where: { id: ticketId },
    data: { status: 'CONFIRMED', qrCode, qrPayload, paymentStatus: 'SUCCESS', amountPaid },
  });

  await createNotification(ticket.userId, 'TICKET_CONFIRMED', 'Ticket Confirmed', `Your ticket for ${ticket.event.title} is confirmed!`, { ticketId });
  await createNotification(ticket.event.creatorId, 'PAYMENT_SUCCESS', 'New Ticket Sold', `${ticket.user.name} purchased a ticket for ${ticket.event.title}`, { ticketId, reference });
  sendMail(ticket.user.email, `Ticket Confirmed: ${ticket.event.title}`, ticketConfirmedEmailHtml(ticket.user.name, ticket.event.title, qrCode)).catch(() => {});
};

export const scanTicket = async (creatorId: string, qrPayload: string) => {
  const payload = verifyQRPayload(qrPayload);
  if (!payload) throw { status: 400, message: 'Invalid QR code' };

  const ticket = await prisma.ticket.findUnique({
    where: { id: payload.ticketId },
    include: { event: true, user: { select: { id: true, name: true, email: true } } },
  });
  if (!ticket) throw { status: 404, message: 'Ticket not found' };
  if (ticket.event.creatorId !== creatorId) throw { status: 403, message: 'Forbidden' };
  if (ticket.status === 'SCANNED') throw { status: 400, message: 'Ticket already scanned' };
  if (ticket.status !== 'CONFIRMED') throw { status: 400, message: 'Ticket is not valid' };

  const updated = await prisma.ticket.update({
    where: { id: ticket.id },
    data: { status: 'SCANNED', scannedAt: new Date(), scannedBy: creatorId },
  });

  await createNotification(ticket.userId, 'TICKET_SCANNED', 'Ticket Scanned', `Your ticket for ${ticket.event.title} was scanned.`, { ticketId: ticket.id });
  return { ticket: updated, user: ticket.user, event: { id: ticket.event.id, title: ticket.event.title } };
};

export const getUserTickets = async (userId: string, page: unknown, limit: unknown) => {
  const p = parsePagination(page, limit);
  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where: { userId },
      include: { event: { select: { id: true, title: true, slug: true, startDate: true, location: true, imageUrl: true } } },
      orderBy: { createdAt: 'desc' },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.ticket.count({ where: { userId } }),
  ]);
  return { tickets, meta: buildMeta(total, p.page, p.limit) };
};

export const getTicketById = async (userId: string, ticketId: string) => {
  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, userId },
    include: { event: true },
  });
  if (!ticket) throw { status: 404, message: 'Ticket not found' };
  return ticket;
};
