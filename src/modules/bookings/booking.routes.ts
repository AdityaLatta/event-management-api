import { Router } from 'express';
import { BookingController } from './booking.controller';
import { validate } from '../../shared/middleware/validate';
import { requireAuth } from '../../shared/middleware/requireAuth';
import { requireRole } from '../../shared/middleware/requireRole';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { createBookingSchema, bookingIdParamSchema } from './booking.schemas';

export function createBookingRouter(controller: BookingController): Router {
  const router = Router();

  // All booking routes require authentication as CUSTOMER
  router.use(requireAuth, requireRole('CUSTOMER'));

  router.post(
    '/',
    validate({ body: createBookingSchema }),
    asyncHandler(controller.create)
  );

  router.get('/', asyncHandler(controller.findAll));

  router.get(
    '/:id',
    validate({ params: bookingIdParamSchema }),
    asyncHandler(controller.findById)
  );

  router.delete(
    '/:id',
    validate({ params: bookingIdParamSchema }),
    asyncHandler(controller.cancel)
  );

  return router;
}
