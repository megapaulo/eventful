import { Response } from 'express';
import * as ReminderService from '../services/reminder.service';
import { ok, created } from '../utils/response';
import { AuthRequest } from '../types';
import { param } from '../utils/query';

const handle = (res: Response, err: { status?: number; message?: string } & Error) =>
  res.status(err.status ?? 500).json({ success: false, message: err.message ?? 'Server error' });

export const setReminder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const reminder = await ReminderService.setReminder(req.user!.sub, req.body);
    created(res, reminder, 'Reminder set');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getReminders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const reminders = await ReminderService.getUserReminders(req.user!.sub);
    ok(res, reminders);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const deleteReminder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ReminderService.deleteReminder(req.user!.sub, param(req.params['id']));
    ok(res, null, 'Reminder deleted');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};
