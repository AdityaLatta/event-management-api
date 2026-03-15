import { Request, Response } from 'express';
import { BookingService } from './booking.service';
import { AppResponse } from '../../shared/response/AppResponse';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookingService.create(req.user!.id, req.body);
    AppResponse.created({ res, message: 'Tickets booked successfully', data: booking });
  };

  findAll = async (req: Request, res: Response): Promise<void> => {
    const bookings = await this.bookingService.findByCustomer(req.user!.id);
    AppResponse.success({ res, message: 'Bookings retrieved', data: bookings });
  };

  findById = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookingService.findById(req.params.id as string, req.user!.id);
    AppResponse.success({ res, message: 'Booking retrieved', data: booking });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookingService.cancel(req.params.id as string, req.user!.id);
    AppResponse.success({ res, message: 'Booking cancelled successfully', data: booking });
  };
}
