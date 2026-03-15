import { BookingRepository } from './booking.repository';
import { EventRepository } from '../events/event.repository';
import { UserRepository } from '../users/user.repository';
import { BookingService } from './booking.service';
import { BookingController } from './booking.controller';
import { createBookingRouter } from './booking.routes';

// Composition root — wires all booking dependencies
const bookingRepository = new BookingRepository();
const eventRepository = new EventRepository();
const userRepository = new UserRepository();
const bookingService = new BookingService(bookingRepository, eventRepository, userRepository);
const bookingController = new BookingController(bookingService);

export const bookingRouter = createBookingRouter(bookingController);
