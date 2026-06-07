import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

export const validate =
  (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error.issues ?? [];
      const errors = issues.map((e) => ({
        field: e.path.map(String).join('.'),
        message: e.message,
      }));
      res.status(400).json({ success: false, message: 'Validation failed', errors });
      return;
    }
    req[source] = result.data;
    next();
  };
