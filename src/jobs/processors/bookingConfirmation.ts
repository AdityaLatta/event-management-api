import { logger } from '../../shared/logger';

interface BookingConfirmationPayload {
  bookingId: string;
  customerEmail: string;
  customerName: string;
  eventTitle: string;
  ticketsCount: number;
  totalPrice: number;
}

export async function processBookingConfirmation(payload: unknown): Promise<void> {
  const data = payload as BookingConfirmationPayload;

  // Simulate email sending with a slight delay
  await new Promise((resolve) => setTimeout(resolve, 100));

  logger.info(
    {
      bookingId: data.bookingId,
      to: data.customerEmail,
      event: data.eventTitle,
      tickets: data.ticketsCount,
      total: data.totalPrice,
    },
    `[EMAIL] Booking confirmation sent to ${data.customerEmail} for event '${data.eventTitle}' — ${data.ticketsCount} ticket(s), total: $${data.totalPrice}`
  );
}
