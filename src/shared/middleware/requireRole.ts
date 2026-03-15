import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';

type Role = 'ORGANIZER' | 'CUSTOMER';

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw AppError.unauthorized();
    }

    if (!roles.includes(req.user.role as Role)) {
      throw AppError.forbidden('You do not have permission to perform this action');
    }

    next();
  };
}
