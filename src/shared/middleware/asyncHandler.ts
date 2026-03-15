import { Request, Response, NextFunction, RequestHandler } from 'express';

/**
 * Wraps an async Express handler to catch errors and forward them to next().
 * Avoids repetitive try/catch blocks in every controller method.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
