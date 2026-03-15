import { EventRepository, EventRow } from './event.repository';
import { BookingRepository } from '../bookings/booking.repository';
import { AppError } from '../../shared/errors/AppError';
import { logger } from '../../shared/logger';
import { jobQueue } from '../../jobs';
import { CreateEventInput, UpdateEventInput } from './event.schemas';

export class EventService {
  constructor(
    private readonly eventRepo: EventRepository,
    private readonly bookingRepo: BookingRepository
  ) {}

  async create(organizerId: string, input: CreateEventInput): Promise<EventRow> {
    const event = await this.eventRepo.create({
      organizerId,
      title: input.title,
      description: input.description,
      eventDate: new Date(input.eventDate),
      totalTickets: input.totalTickets,
      price: input.price,
      status: input.status,
    });

    logger.info({ eventId: event.id, organizerId }, 'Event created');
    return event;
  }

  async findById(id: string): Promise<EventRow> {
    const event = await this.eventRepo.findById(id);
    if (!event) {
      throw AppError.notFound('Event not found');
    }
    return event;
  }

  async findAll(filters: { page?: number; limit?: number }) {
    return this.eventRepo.findAll(filters);
  }

  async findByOrganizer(organizerId: string): Promise<EventRow[]> {
    return this.eventRepo.findByOrganizer(organizerId);
  }

  async update(eventId: string, organizerId: string, input: UpdateEventInput): Promise<EventRow> {
    const event = await this.eventRepo.findById(eventId);

    if (!event) {
      throw AppError.notFound('Event not found');
    }

    // Ownership check
    if (event.organizer_id !== organizerId) {
      throw AppError.forbidden('You can only update your own events');
    }

    if (event.status === 'CANCELLED') {
      throw AppError.badRequest('Cannot update a cancelled event');
    }

    // If totalTickets changes, adjust availableTickets proportionally
    const updateData: Record<string, unknown> = { ...input };
    if (input.totalTickets !== undefined) {
      const ticketsDiff = input.totalTickets - event.total_tickets;
      const newAvailable = event.available_tickets + ticketsDiff;
      if (newAvailable < 0) {
        throw AppError.badRequest(
          `Cannot reduce total tickets below already booked count. ${event.total_tickets - event.available_tickets} tickets are already booked.`
        );
      }
      updateData.availableTickets = newAvailable;
    }

    if (input.eventDate) {
      updateData.eventDate = new Date(input.eventDate);
    }

    const updated = await this.eventRepo.update(eventId, updateData);
    if (!updated) {
      throw AppError.notFound('Event not found');
    }

    logger.info({ eventId, organizerId }, 'Event updated');

    // Background job: Notify all booked customers about the update
    const updatedFields = Object.keys(input);
    const bookedCustomers = await this.bookingRepo.findCustomersByEvent(eventId);

    if (bookedCustomers.length > 0) {
      jobQueue.enqueue('event-update-notification', {
        eventId,
        eventTitle: updated.title,
        updatedFields,
        affectedCustomers: bookedCustomers,
      });
    }

    return updated;
  }

  async delete(eventId: string, organizerId: string): Promise<void> {
    const event = await this.eventRepo.findById(eventId);

    if (!event) {
      throw AppError.notFound('Event not found');
    }

    if (event.organizer_id !== organizerId) {
      throw AppError.forbidden('You can only delete your own events');
    }

    await this.eventRepo.delete(eventId);
    logger.info({ eventId, organizerId }, 'Event deleted');
  }
}
