import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../utils/jsonParser.js';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded PDF exceeds the maximum allowed size limit.'
        : `File upload error: ${err.message}`;
    res.status(400).json({
      error: {
        code: 'UPLOAD_ERROR',
        message
      }
    });
    return;
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(err.message, { code: err.code, path: req.path });
    }
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {})
      }
    });
    return;
  }

  const fallbackMessage =
    err instanceof Error ? err.message : 'An unexpected server error occurred.';
  logger.error('Unhandled API exception', { path: req.path, error: fallbackMessage });

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Something went wrong on the server. Please try again.'
    }
  });
}
