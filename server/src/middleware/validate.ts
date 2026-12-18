import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { AppError } from '../utils/jsonParser.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message
      }));
      next(
        new AppError(
          issues[0]?.message || 'Request validation failed.',
          400,
          'VALIDATION_ERROR',
          issues
        )
      );
      return;
    }
    req.body = parsed.data;
    next();
  };
}
