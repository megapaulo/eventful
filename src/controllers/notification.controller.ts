import { Response } from 'express';
import * as NotifService from '../services/notification.service';
import { ok } from '../utils/response';
import { AuthRequest } from '../types';
import { qs, param } from '../utils/query';

const handle = (res: Response, err: { status?: number; message?: string } & Error) =>
  res.status(err.status ?? 500).json({ success: false, message: err.message ?? 'Server error' });

export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(qs(req.query['page']) ?? '1', 10);
    const limit = parseInt(qs(req.query['limit']) ?? '20', 10);
    const { notifications, total, unread } = await NotifService.getUserNotifications(req.user!.sub, page, limit);
    ok(res, { notifications, unread }, 'Notifications fetched', {
      page, limit, total, totalPages: Math.ceil(total / limit),
    });
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const markAllRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await NotifService.markAllRead(req.user!.sub);
    ok(res, null, 'All notifications marked as read');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const markOneRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await NotifService.markOneRead(req.user!.sub, param(req.params['id']));
    ok(res, null, 'Notification marked as read');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};
