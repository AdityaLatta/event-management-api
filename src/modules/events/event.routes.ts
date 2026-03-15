import { Router } from 'express';
import { EventController } from './event.controller';
import { validate } from '../../shared/middleware/validate';
import { requireAuth } from '../../shared/middleware/requireAuth';
import { requireRole } from '../../shared/middleware/requireRole';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import {
  createEventSchema,
  updateEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
} from './event.schemas';

export function createEventRouter(controller: EventController): Router {
  const router = Router();

  // Public routes
  router.get(
    '/',
    validate({ query: listEventsQuerySchema }),
    asyncHandler(controller.findAll)
  );

  // Organizer-only routes (MUST come before /:id to avoid route conflict)
  router.get(
    '/my/events',
    requireAuth,
    requireRole('ORGANIZER'),
    asyncHandler(controller.findMyEvents)
  );
  router.post(
    '/',
    requireAuth,
    requireRole('ORGANIZER'),
    validate({ body: createEventSchema }),
    asyncHandler(controller.create)
  );
  router.put(
    '/:id',
    requireAuth,
    requireRole('ORGANIZER'),
    validate({ params: eventIdParamSchema, body: updateEventSchema }),
    asyncHandler(controller.update)
  );
  router.delete(
    '/:id',
    requireAuth,
    requireRole('ORGANIZER'),
    validate({ params: eventIdParamSchema }),
    asyncHandler(controller.delete)
  );

  // Public: single event (after /my/events so it doesn't catch 'my' as :id)
  router.get(
    '/:id',
    validate({ params: eventIdParamSchema }),
    asyncHandler(controller.findById)
  );

  return router;
}
