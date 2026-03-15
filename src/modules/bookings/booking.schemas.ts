import { z } from 'zod';

export const createBookingSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
  ticketsCount: z.number().int().min(1, 'Must book at least 1 ticket').max(10, 'Maximum 10 tickets per booking'),
});

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
