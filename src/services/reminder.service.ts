import prisma from '../config/prisma';
import dayjs from 'dayjs';

interface SetReminderInput {
  eventId: string;
  daysBefore: number;
  timeOfDay?: string;
}

export const setReminder = async (userId: string, input: SetReminderInput) => {
  const event = await prisma.event.findUnique({ where: { id: input.eventId } });
  if (!event) throw { status: 404, message: 'Event not found' };
  if (event.status === 'CANCELLED') throw { status: 400, message: 'Cannot set reminder for cancelled event' };

  const timeOfDay = input.timeOfDay ?? '09:00';
  const [h, m] = timeOfDay.split(':').map(Number);
  const scheduledAt = dayjs(event.startDate)
    .subtract(input.daysBefore, 'day')
    .hour(h)
    .minute(m)
    .second(0)
    .millisecond(0)
    .toDate();

  if (scheduledAt < new Date()) throw { status: 400, message: 'Reminder time is in the past' };

  return prisma.reminder.upsert({
    where: {
      userId_eventId_daysBefore_timeOfDay: {
        userId,
        eventId: input.eventId,
        daysBefore: input.daysBefore,
        timeOfDay,
      },
    },
    update: { scheduledAt, sent: false, sentAt: null },
    create: { userId, eventId: input.eventId, daysBefore: input.daysBefore, timeOfDay, scheduledAt },
  });
};

export const getUserReminders = async (userId: string) => {
  return prisma.reminder.findMany({
    where: { userId },
    include: { event: { select: { id: true, title: true, startDate: true } } },
    orderBy: { scheduledAt: 'asc' },
  });
};

export const deleteReminder = async (userId: string, reminderId: string) => {
  const r = await prisma.reminder.findFirst({ where: { id: reminderId, userId } });
  if (!r) throw { status: 404, message: 'Reminder not found' };
  await prisma.reminder.delete({ where: { id: reminderId } });
};

export const getDueReminders = async () => {
  return prisma.reminder.findMany({
    where: { sent: false, scheduledAt: { lte: new Date() } },
    include: { user: true, event: { select: { id: true, title: true, startDate: true } } },
  });
};

export const markReminderSent = async (id: string) => {
  await prisma.reminder.update({ where: { id }, data: { sent: true, sentAt: new Date() } });
};
