import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validate } from '../../shared/middleware/validate';
import { requireAuth } from '../../shared/middleware/requireAuth';
import { asyncHandler } from '../../shared/middleware/asyncHandler';
import { registerSchema, loginSchema, refreshTokenSchema } from './auth.schemas';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validate({ body: registerSchema }), asyncHandler(controller.register));
  router.post('/login', validate({ body: loginSchema }), asyncHandler(controller.login));
  router.post('/refresh', validate({ body: refreshTokenSchema }), asyncHandler(controller.refresh));
  router.post('/logout', validate({ body: refreshTokenSchema }), asyncHandler(controller.logout));
  router.get('/me', requireAuth, asyncHandler(controller.me));

  return router;
}
