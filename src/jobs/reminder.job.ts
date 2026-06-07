import { CronJob } from 'cron';
import { getDueReminders, markReminderSent } from '../services/reminder.service';
import { createNotification } from '../services/notification.service';
import { sendMail, reminderEmailHtml } from '../services/email.service';
import dayjs from 'dayjs';

const processReminders = async () => {
  const reminders = await getDueReminders();
  for (const reminder of reminders) {
    try {
      const daysLeft = dayjs(reminder.event.startDate).diff(dayjs(), 'day');
      await createNotification(
        reminder.userId,
        'REMINDER',
        `Upcoming Event: ${reminder.event.title}`,
        `Your event "${reminder.event.title}" is in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`,
        { eventId: reminder.eventId },
      );
      if (reminder.user.email) {
        sendMail(
          reminder.user.email,
          `Reminder: ${reminder.event.title} is coming up!`,
          reminderEmailHtml(reminder.user.name, reminder.event.title, reminder.event.startDate, daysLeft),
        ).catch(() => {});
      }
      await markReminderSent(reminder.id);
    } catch (e) {
      console.error('[ReminderJob] Failed for reminder', reminder.id, e);
    }
  }
};

export const startReminderJob = () => {
  const job = new CronJob('* * * * *', processReminders, null, true, 'UTC');
  console.log('[ReminderJob] Started — runs every minute');
  return job;
};
