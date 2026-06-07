import { z } from 'zod';

export const createEventSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10),
  location: z.string().min(3),
  venue: z.string().optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  imageUrl: z.string().url().optional(),
  price: z.number().min(0).default(0),
  capacity: z.number().int().min(1),
  category: z.string().optional(),
  tags: z.array(z.string()).default([]),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
}).refine((d) => d.endDate > d.startDate, { message: 'endDate must be after startDate', path: ['endDate'] });

export const updateEventSchema = createEventSchema.partial();

export const reminderSchema = z.object({
  eventId: z.string().uuid(),
  daysBefore: z.number().int().min(0).max(365),
  timeOfDay: z.string().regex(/^\d{2}:\d{2}$/, 'Format: HH:MM').optional(),
});
