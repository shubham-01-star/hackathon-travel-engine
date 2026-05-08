/**
 * @module controllers/refine
 * @description Controller for POST /api/trips/refine (SSE endpoint).
 * Implements real_time_replanning by accepting a dynamic constraint
 * and streaming the refined itinerary back to the client via Server-Sent Events.
 */

import { Request, Response, NextFunction } from 'express';
import { refineItinerary } from '../services/gemini.service';
import { getDb, saveDb } from '../db/client';
import { logger } from '../db/logger';
import type { RefineTripRequest } from '../types';

/**
 * Handles POST /api/trips/refine via Server-Sent Events (SSE).
 * Accepts a dynamic_constraint and the current itinerary,
 * calls Gemini for real_time_replanning, updates the trip in SQLite,
 * and streams the refined result back to the client.
 *
 * SSE Events:
 * - `status` — progress message during refinement
 * - `complete` — refined itinerary data
 * - `error` — error message if refinement fails
 *
 * @param req - Express Request with validated RefineTripRequest body.
 * @param res - Express Response configured for SSE streaming.
 * @param _next - Express NextFunction (unused; errors handled inline via SSE).
 */
export async function refineTrip(
  req: Request,
  res: Response,
  _next: NextFunction
): Promise<void> {
  const body = req.body as RefineTripRequest;

  // Set SSE headers for real-time streaming
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Send initial status event
  res.write(
    `event: status\ndata: ${JSON.stringify({
      message: 'Analyzing dynamic_constraint and initiating real_time_replanning...',
    })}\n\n`
  );

  try {
    // Call Gemini for itinerary refinement
    const refined = await refineItinerary(
      body.itinerary,
      body.constraint,
      body.weather
    );

    // Update the trip in SQLite (append constraint to log)
    try {
      const db = getDb();
      const results = db.exec(
        'SELECT constraint_log FROM trips WHERE id = ?',
        [body.trip_id]
      );

      if (results.length > 0 && results[0].values.length > 0) {
        const constraintLogStr = results[0].values[0][0] as string;
        const constraints = JSON.parse(constraintLogStr || '[]') as string[];
        constraints.push(body.constraint);

        db.run(
          `UPDATE trips SET itinerary_json = ?, constraint_log = ? WHERE id = ?`,
          [
            JSON.stringify(refined),
            JSON.stringify(constraints),
            body.trip_id,
          ]
        );

        saveDb();
        logger.info('Trip refined and saved', {
          tripId: body.trip_id,
          constraint: body.constraint,
        });
      }
    } catch (dbErr: unknown) {
      logger.warn('Failed to update trip in DB after refine', {
        error: dbErr instanceof Error ? dbErr.message : String(dbErr),
      });
    }

    // Send complete event with real_time_replanning result
    res.write(`event: complete\ndata: ${JSON.stringify(refined)}\n\n`);
  } catch (error: unknown) {
    logger.error('Refine failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    res.write(
      `event: error\ndata: ${JSON.stringify({
        message: 'Failed to refine itinerary. Please try again.',
      })}\n\n`
    );
  } finally {
    res.end();
  }
}
