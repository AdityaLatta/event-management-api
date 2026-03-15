import { EventRepository } from './event.repository';
import { BookingRepository } from '../bookings/booking.repository';
import { EventService } from './event.service';
import { EventController } from './event.controller';
import { createEventRouter } from './event.routes';

// Composition root — wires all event dependencies
const eventRepository = new EventRepository();
const bookingRepository = new BookingRepository();
const eventService = new EventService(eventRepository, bookingRepository);
const eventController = new EventController(eventService);

export const eventRouter = createEventRouter(eventController);
