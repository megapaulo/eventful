import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: { status?: number; message?: string } & Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const status = err.status ?? 500;
  const message = err.message ?? 'Internal server error';
  console.error(`[Error ${status}]`, message);
  res.status(status).json({ success: false, message });
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({ success: false, message: 'Route not found' });
};
