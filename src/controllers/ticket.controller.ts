import { Response } from 'express';
import * as TicketService from '../services/ticket.service';
import { ok } from '../utils/response';
import { AuthRequest } from '../types';
import { qs, param } from '../utils/query';

const handle = (res: Response, err: { status?: number; message?: string } & Error) =>
  res.status(err.status ?? 500).json({ success: false, message: err.message ?? 'Server error' });

export const purchaseTicket = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await TicketService.purchaseTicket(req.user!.sub, param(req.params['eventId']));
    ok(res, result, 'Ticket purchase initiated');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const scanTicket = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = await TicketService.scanTicket(req.user!.sub, req.body.qrPayload as string);
    ok(res, result, 'Ticket scanned successfully');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getMyTickets = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tickets, meta } = await TicketService.getUserTickets(req.user!.sub, qs(req.query['page']), qs(req.query['limit']));
    ok(res, tickets, 'Your tickets', meta);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getTicketById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ticket = await TicketService.getTicketById(req.user!.sub, param(req.params['id']));
    ok(res, ticket);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};
