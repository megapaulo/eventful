import prisma from '../config/prisma';
import { NotificationType, Prisma } from '@prisma/client';

export const createNotification = async (
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  data?: Record<string, unknown>,
) => {
  return prisma.notification.create({ data: { userId, type, title, message, data: data as Prisma.InputJsonValue | undefined } });
};

export const getUserNotifications = async (userId: string, page: number, limit: number) => {
  const [notifications, total, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where: { userId } }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);
  return { notifications, total, unread };
};

export const markAllRead = async (userId: string) => {
  await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
};

export const markOneRead = async (userId: string, id: string) => {
  return prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
};

export const notifyEventAttendees = async (
  eventId: string,
  type: NotificationType,
  title: string,
  message: string,
) => {
  const tickets = await prisma.ticket.findMany({
    where: { eventId, status: { in: ['CONFIRMED', 'SCANNED'] } },
    select: { userId: true },
  });
  const unique = [...new Set(tickets.map((t: { userId: string }) => t.userId))];
  await prisma.notification.createMany({
    data: unique.map((userId) => ({ userId, type, title, message, data: { eventId } as Prisma.InputJsonValue })),
    skipDuplicates: true,
  });
};
