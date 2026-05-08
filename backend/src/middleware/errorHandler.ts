/**
 * @module middleware/errorHandler
 * @description Global Express error handler.
 * Logs full error details internally via Winston and returns
 * a sanitized response to the client — never leaking stack traces
 * or internal implementation details.
 */

import { Request, Response, NextFunction } from 'express';
import { logger } from '../db/logger';
import { HttpError } from '../types';

/**
 * Global error-handling middleware for Express.
 * Catches all unhandled errors from route handlers and returns
 * a generic error message to the client. Stack traces and internal
 * details are logged server-side only.
 *
 * @param err - The error thrown by a route handler or middleware.
 * @param _req - Express Request (unused).
 * @param res - Express Response used to send the error payload.
 * @param _next - Express NextFunction (unused but required by Express signature).
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log full error details internally (never sent to client)
  logger.error('Unhandled error:', {
    message: err.message,
    stack: err.stack,
    name: err.name,
  });

  // Determine status code from typed HttpError or default to 500
  const statusCode = err instanceof HttpError ? err.statusCode : 500;

  // Always return a generic message in production; show err.message in dev
  const isProduction = process.env.NODE_ENV === 'production';

  res.status(statusCode).json({
    error: isProduction
      ? 'An unexpected error occurred. Please try again.'
      : err.message,
  });
}
