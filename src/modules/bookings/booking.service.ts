import { BookingRepository, BookingRow } from './booking.repository';
import { EventRepository } from '../events/event.repository';
import { UserRepository } from '../users/user.repository';
import { AppError } from '../../shared/errors/AppError';
import { logger } from '../../shared/logger';
import { jobQueue } from '../../jobs';
import { CreateBookingInput } from './booking.schemas';

export class BookingService {
  constructor(
    private readonly bookingRepo: BookingRepository,
    private readonly eventRepo: EventRepository,
    private readonly userRepo: UserRepository
  ) {}

  async create(customerId: string, input: CreateBookingInput): Promise<BookingRow> {
    // Find the event
    const event = await this.eventRepo.findById(input.eventId);
    if (!event) {
      throw AppError.notFound('Event not found');
    }

    if (event.status !== 'PUBLISHED') {
      throw AppError.badRequest('Event is not available for booking');
    }

    if (event.event_date < new Date()) {
      throw AppError.badRequest('Cannot book tickets for a past event');
    }

    // Atomically decrement tickets (prevents race conditions / overbooking)
    const ticketsReserved = await this.eventRepo.decrementTickets(
      input.eventId,
      input.ticketsCount
    );

    if (!ticketsReserved) {
      throw AppError.badRequest('Not enough tickets available');
    }

    // Calculate total price
    const totalPrice = parseFloat(event.price) * input.ticketsCount;

    // Create booking
    const booking = await this.bookingRepo.create({
      customerId,
      eventId: input.eventId,
      ticketsCount: input.ticketsCount,
      totalPrice,
    });

    // Get customer details for the confirmation job
    const customer = await this.userRepo.findById(customerId);

    logger.info(
      { bookingId: booking.id, customerId, eventId: input.eventId },
      'Booking created'
    );

    // Background job: Booking confirmation
    jobQueue.enqueue('booking-confirmation', {
      bookingId: booking.id,
      customerEmail: customer?.email,
      customerName: customer?.name,
      eventTitle: event.title,
      ticketsCount: input.ticketsCount,
      totalPrice,
    });

    return booking;
  }

  async findByCustomer(customerId: string): Promise<BookingRow[]> {
    return this.bookingRepo.findByCustomer(customerId);
  }

  async findById(bookingId: string, customerId: string): Promise<BookingRow> {
    const booking = await this.bookingRepo.findById(bookingId);

    if (!booking) {
      throw AppError.notFound('Booking not found');
    }

    if (booking.customer_id !== customerId) {
      throw AppError.forbidden('You can only view your own bookings');
    }

    return booking;
  }

  async cancel(bookingId: string, customerId: string): Promise<BookingRow> {
    const booking = await this.bookingRepo.findById(bookingId);

    if (!booking) {
      throw AppError.notFound('Booking not found');
    }

    if (booking.customer_id !== customerId) {
      throw AppError.forbidden('You can only cancel your own bookings');
    }

    if (booking.status === 'CANCELLED') {
      throw AppError.badRequest('Booking is already cancelled');
    }

    // Cancel the booking
    const cancelled = await this.bookingRepo.cancel(bookingId);
    if (!cancelled) {
      throw AppError.badRequest('Unable to cancel booking');
    }

    // Restore tickets to the event
    await this.eventRepo.incrementTickets(booking.event_id, booking.tickets_count);

    logger.info({ bookingId, customerId }, 'Booking cancelled, tickets restored');

    return cancelled;
  }
}
