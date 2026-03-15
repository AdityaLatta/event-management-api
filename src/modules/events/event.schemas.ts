import { z } from 'zod';

export const createEventSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(255),
  description: z.string().max(2000).optional(),
  eventDate: z.string().datetime('Invalid datetime format (use ISO 8601)'),
  totalTickets: z.number().int().min(1, 'Must have at least 1 ticket'),
  price: z.number().min(0, 'Price cannot be negative'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
});

export const updateEventSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  description: z.string().max(2000).optional(),
  eventDate: z.string().datetime().optional(),
  totalTickets: z.number().int().min(1).optional(),
  price: z.number().min(0).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CANCELLED']).optional(),
});

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID'),
});

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
