import { Request, Response } from 'express';
import * as EventService from '../services/event.service';
import { ok, created } from '../utils/response';
import { AuthRequest } from '../types';
import { qs, param } from '../utils/query';

const handle = (res: Response, err: { status?: number; message?: string } & Error) =>
  res.status(err.status ?? 500).json({ success: false, message: err.message ?? 'Server error' });

export const createEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const event = await EventService.createEvent(req.user!.sub, req.body);
    created(res, event, 'Event created');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getEvents = async (req: Request, res: Response): Promise<void> => {
  try {
    const { events, meta } = await EventService.getEvents(req.query as Record<string, unknown>);
    ok(res, events, 'Events fetched', meta);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getEventBySlug = async (req: Request, res: Response): Promise<void> => {
  try {
    const event = await EventService.getEventBySlug(param(req.params['slug']));
    ok(res, event);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const updateEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const event = await EventService.updateEvent(param(req.params['id']), req.user!.sub, req.body);
    ok(res, event, 'Event updated');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const deleteEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await EventService.deleteEvent(param(req.params['id']), req.user!.sub);
    ok(res, null, 'Event deleted');
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getMyEvents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { events, meta } = await EventService.getCreatorEvents(req.user!.sub, qs(req.query['page']), qs(req.query['limit']));
    ok(res, events, 'Your events', meta);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getShareLinks = async (req: Request, res: Response): Promise<void> => {
  try {
    const links = EventService.getShareLinks(param(req.params['slug']));
    ok(res, links);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};

export const getAttendees = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = await EventService.getEventAttendees(param(req.params['id']), req.user!.sub, qs(req.query['page']), qs(req.query['limit']));
    ok(res, data.tickets, 'Attendees fetched', data.meta);
  } catch (err: unknown) { handle(res, err as { status?: number; message?: string } & Error); }
};
