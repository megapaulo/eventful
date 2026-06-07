import prisma from '../config/prisma';
import { CacheService } from './cache.service';
import { generateSlug } from '../utils/slug';
import { parsePagination, buildMeta } from '../utils/pagination';
import { EventStatus } from '@prisma/client';
import { notifyEventAttendees } from './notification.service';
import { env } from '../config/env';

interface CreateEventInput {
  title: string;
  description: string;
  location: string;
  venue?: string;
  startDate: Date;
  endDate: Date;
  imageUrl?: string;
  price?: number;
  capacity: number;
  category?: string;
  tags?: string[];
}

export const createEvent = async (creatorId: string, input: CreateEventInput) => {
  const slug = generateSlug(input.title);
  const event = await prisma.event.create({
    data: { ...input, slug, creatorId, price: input.price ?? 0, tags: input.tags ?? [] },
  });
  await CacheService.invalidatePattern(`events:list:*`);
  return event;
};

export const getEvents = async (query: {
  page?: unknown;
  limit?: unknown;
  category?: string;
  search?: string;
  status?: EventStatus;
}) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const where: Record<string, unknown> = { status: query.status ?? EventStatus.PUBLISHED };
  if (query.category) where.category = query.category;
  if (query.search) where.title = { contains: query.search, mode: 'insensitive' };

  const cacheKey = `events:list:${JSON.stringify({ page, limit, ...where })}`;
  return CacheService.getOrSet(cacheKey, async () => {
    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: { creator: { select: { id: true, name: true, avatar: true } } },
        orderBy: { startDate: 'asc' },
        skip,
        take: limit,
      }),
      prisma.event.count({ where }),
    ]);
    return { events, meta: buildMeta(total, page, limit) };
  });
};

export const getEventBySlug = async (slug: string) => {
  return CacheService.getOrSet(`events:slug:${slug}`, async () => {
    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        creator: { select: { id: true, name: true, avatar: true } },
        _count: { select: { tickets: { where: { status: { in: ['CONFIRMED', 'SCANNED'] } } } } },
      },
    });
    if (!event) throw { status: 404, message: 'Event not found' };
    return event;
  });
};

export const getEventById = async (id: string) => {
  const event = await prisma.event.findUnique({
    where: { id },
    include: { creator: { select: { id: true, name: true, avatar: true } } },
  });
  if (!event) throw { status: 404, message: 'Event not found' };
  return event;
};

export const updateEvent = async (id: string, creatorId: string, input: Partial<CreateEventInput> & { status?: EventStatus }) => {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw { status: 404, message: 'Event not found' };
  if (event.creatorId !== creatorId) throw { status: 403, message: 'Forbidden' };

  const wasCancelled = input.status === EventStatus.CANCELLED && event.status !== EventStatus.CANCELLED;
  const updated = await prisma.event.update({ where: { id }, data: input });

  await CacheService.invalidatePattern(`events:*`);
  if (wasCancelled) {
    await notifyEventAttendees(id, 'EVENT_CANCEL', 'Event Cancelled', `${event.title} has been cancelled.`);
  } else if (input.title || input.description || input.startDate || input.location) {
    await notifyEventAttendees(id, 'EVENT_UPDATE', 'Event Updated', `${event.title} has been updated. Check the latest details.`);
  }
  return updated;
};

export const deleteEvent = async (id: string, creatorId: string) => {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) throw { status: 404, message: 'Event not found' };
  if (event.creatorId !== creatorId) throw { status: 403, message: 'Forbidden' };
  await prisma.event.delete({ where: { id } });
  await CacheService.invalidatePattern(`events:*`);
};

export const getCreatorEvents = async (creatorId: string, page: unknown, limit: unknown) => {
  const p = parsePagination(page, limit);
  const [events, total] = await Promise.all([
    prisma.event.findMany({
      where: { creatorId },
      include: { _count: { select: { tickets: true } } },
      orderBy: { createdAt: 'desc' },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.event.count({ where: { creatorId } }),
  ]);
  return { events, meta: buildMeta(total, p.page, p.limit) };
};

export const getShareLinks = (slug: string) => {
  const url = encodeURIComponent(`${env.appUrl}/events/${slug}`);
  const title = encodeURIComponent('Check out this event on Eventful!');
  return {
    eventUrl: `${env.appUrl}/events/${slug}`,
    twitter: `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    whatsapp: `https://api.whatsapp.com/send?text=${title}%20${url}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    copyLink: `${env.appUrl}/events/${slug}`,
  };
};

export const getEventAttendees = async (eventId: string, creatorId: string, page: unknown, limit: unknown) => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw { status: 404, message: 'Event not found' };
  if (event.creatorId !== creatorId) throw { status: 403, message: 'Forbidden' };
  const p = parsePagination(page, limit);
  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where: { eventId, status: { in: ['CONFIRMED', 'SCANNED'] } },
      include: { user: { select: { id: true, name: true, email: true, avatar: true } } },
      orderBy: { createdAt: 'desc' },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.ticket.count({ where: { eventId, status: { in: ['CONFIRMED', 'SCANNED'] } } }),
  ]);
  return { tickets, meta: buildMeta(total, p.page, p.limit) };
};
