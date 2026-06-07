import { Response } from 'express';
import * as AnalyticsService from '../services/analytics.service';
import { ok } from '../utils/response';
import { AuthRequest } from '../types';
import { parsePagination } from '../utils/pagination';
import { qs, param } from '../utils/query';

const handle = (res: Response, err: { status?: number; message?: string } & Error) =>
  res.status(err.status ?? 500).json({ success: false, message: err.message ?? 'Server error' });

export const getOverview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = await AnalyticsService.getCreatorOverview(req.user!.sub);
    ok(res, data);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getEventAnalytics = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = await AnalyticsService.getEventAnalytics(param(req.params['eventId']), req.user!.sub);
    ok(res, data);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getPayments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page, limit } = parsePagination(qs(req.query['page']), qs(req.query['limit']));
    const data = await AnalyticsService.getCreatorPayments(req.user!.sub, page, limit);
    ok(res, data.payments, 'Payments fetched', {
      page: data.page, limit: data.limit, total: data.total, totalPages: data.totalPages,
    });
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};
