import { Response } from 'express';

interface SuccessResponseOptions<T> {
  res: Response;
  statusCode?: number;
  message: string;
  data?: T;
  meta?: Record<string, unknown>;
}

export class AppResponse {
  static success<T>({ res, statusCode = 200, message, data, meta }: SuccessResponseOptions<T>): void {
    res.status(statusCode).json({
      success: true,
      message,
      ...(data !== undefined && { data }),
      ...(meta !== undefined && { meta }),
    });
  }

  static created<T>({ res, message, data }: Omit<SuccessResponseOptions<T>, 'statusCode'>): void {
    AppResponse.success({ res, statusCode: 201, message, data });
  }

  static noContent(res: Response): void {
    res.status(204).send();
  }
}
