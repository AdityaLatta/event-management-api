import { Request, Response } from 'express';
import { EventService } from './event.service';
import { AppResponse } from '../../shared/response/AppResponse';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.create(req.user!.id, req.body);
    AppResponse.created({ res, message: 'Event created successfully', data: event });
  };

  findAll = async (req: Request, res: Response): Promise<void> => {
    const page = typeof req.query.page === 'string' ? parseInt(req.query.page, 10) : undefined;
    const limit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) : undefined;
    const result = await this.eventService.findAll({ page, limit });
    AppResponse.success({
      res,
      message: 'Events retrieved',
      data: result.events,
      meta: { total: result.total, page: page ?? 1 },
    });
  };

  findById = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.findById(req.params.id as string);
    AppResponse.success({ res, message: 'Event retrieved', data: event });
  };

  findMyEvents = async (req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.findByOrganizer(req.user!.id);
    AppResponse.success({ res, message: 'Your events retrieved', data: events });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.update(req.params.id as string, req.user!.id, req.body);
    AppResponse.success({ res, message: 'Event updated successfully', data: event });
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.eventService.delete(req.params.id as string, req.user!.id);
    AppResponse.success({ res, message: 'Event deleted successfully' });
  };
}
