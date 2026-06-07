import prisma from '../config/prisma';
import { CacheService } from './cache.service';

export const getCreatorOverview = async (creatorId: string) => {
  return CacheService.getOrSet(`analytics:creator:${creatorId}`, async () => {
    const events = await prisma.event.findMany({
      where: { creatorId },
      select: { id: true },
    });
    const eventIds = events.map((e: { id: string }) => e.id);

    const [totalTickets, totalScanned, revenueData, totalEvents] = await Promise.all([
      prisma.ticket.count({ where: { eventId: { in: eventIds }, status: { in: ['CONFIRMED', 'SCANNED'] } } }),
      prisma.ticket.count({ where: { eventId: { in: eventIds }, status: 'SCANNED' } }),
      prisma.ticket.aggregate({
        where: { eventId: { in: eventIds }, paymentStatus: 'SUCCESS' },
        _sum: { amountPaid: true },
      }),
      prisma.event.count({ where: { creatorId } }),
    ]);

    return {
      totalEvents,
      totalTickets,
      totalScanned,
      totalRevenue: revenueData._sum.amountPaid ?? 0,
      scanRate: totalTickets > 0 ? ((totalScanned / totalTickets) * 100).toFixed(1) : '0',
    };
  }, 60);
};

export const getEventAnalytics = async (eventId: string, creatorId: string) => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw { status: 404, message: 'Event not found' };
  if (event.creatorId !== creatorId) throw { status: 403, message: 'Forbidden' };

  return CacheService.getOrSet(`analytics:event:${eventId}`, async () => {
    const [tickets, revenueData, scanned, pending] = await Promise.all([
      prisma.ticket.findMany({
        where: { eventId },
        select: { status: true, paymentStatus: true, amountPaid: true, createdAt: true },
      }),
      prisma.ticket.aggregate({
        where: { eventId, paymentStatus: 'SUCCESS' },
        _sum: { amountPaid: true },
      }),
      prisma.ticket.count({ where: { eventId, status: 'SCANNED' } }),
      prisma.ticket.count({ where: { eventId, status: 'PENDING' } }),
    ]);

    const confirmed = tickets.filter((t) => t.status === 'CONFIRMED' || t.status === 'SCANNED').length;

    const dailySales: Record<string, { count: number; revenue: number }> = {};
    type TicketRow = { status: string; paymentStatus: string; amountPaid: number; createdAt: Date };
    for (const t of tickets as TicketRow[]) {
      if (t.status === 'CONFIRMED' || t.status === 'SCANNED') {
        const day = t.createdAt.toISOString().split('T')[0];
        if (!dailySales[day]) dailySales[day] = { count: 0, revenue: 0 };
        dailySales[day].count++;
        dailySales[day].revenue += t.amountPaid;
      }
    }

    const paymentBreakdown = {
      free: (tickets as TicketRow[]).filter((t) => t.amountPaid === 0 && (t.status === 'CONFIRMED' || t.status === 'SCANNED')).length,
      paid: (tickets as TicketRow[]).filter((t) => t.amountPaid > 0 && t.paymentStatus === 'SUCCESS').length,
      pending,
      failed: (tickets as TicketRow[]).filter((t) => t.paymentStatus === 'FAILED').length,
    };

    return {
      eventId,
      eventTitle: event.title,
      capacity: event.capacity,
      confirmed,
      scanned,
      pending,
      available: event.capacity - confirmed,
      occupancyRate: ((confirmed / event.capacity) * 100).toFixed(1),
      scanRate: confirmed > 0 ? ((scanned / confirmed) * 100).toFixed(1) : '0',
      totalRevenue: revenueData._sum.amountPaid ?? 0,
      dailySales: Object.entries(dailySales)
        .map(([date, d]) => ({ date, ...d }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      paymentBreakdown,
    };
  }, 60);
};

export const getCreatorPayments = async (creatorId: string, page: number, limit: number) => {
  const events = await prisma.event.findMany({ where: { creatorId }, select: { id: true, title: true } });
  const eventIds = events.map((e) => e.id);
  const eventMap = Object.fromEntries(events.map((e: { id: string; title: string }) => [e.id, e.title]));

  const [payments, total] = await Promise.all([
    prisma.ticket.findMany({
      where: { eventId: { in: eventIds }, paymentStatus: 'SUCCESS' },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.ticket.count({ where: { eventId: { in: eventIds }, paymentStatus: 'SUCCESS' } }),
  ]);

  return {
    payments: (payments as Array<{ eventId: string } & Record<string, unknown>>).map((p) => ({ ...p, eventTitle: eventMap[p.eventId] })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};
