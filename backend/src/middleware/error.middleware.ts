import type { NextFunction, Request, Response } from 'express';
import { logger } from '../utils/logger';

/**
 * Custom operational error class to differentiate between 
 * predictable client errors (4xx) and system failures (5xx).
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction, // Crucial for passing downstream
): void {
  if (res.headersSent) {
    return next(err);
  }

  logger.error('Unhandled application exception:', {
    error: err instanceof Error ? { message: err.message, stack: err.stack } : err
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  const safeMessage = isProduction 
    ? 'An unexpected error occurred on our end.' 
    : (err instanceof Error ? err.message : 'Internal server error');

  res.status(500).json({ error: safeMessage });
}
export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ 
    error: 'The requested resource or endpoint does not exist.' 
  });
}
//--------------------------------------------------------------
// import type { NextFunction, Request, Response } from 'express';
// import { logger } from '../utils/logger';

// export function errorHandler(
//   err: unknown,
//   _req: Request,
//   res: Response,  
//   _next: NextFunction,
// ): void {
//   const message = err instanceof Error ? err.message : 'Internal server error';
//   logger.error('Unhandled error:', err);
//   if (res.headersSent) return;
//   res.status(500).json({ error: message });
// }

// export function notFound(_req: Request, res: Response): void {
//   res.status(404).json({ error: 'Not found' });
// }
