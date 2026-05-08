/**
 * @module controllers/trips
 * @description CRUD controllers for saved trips.
 * Provides list, get-by-id, and delete operations for trip records
 * stored in the SQLite database.
 */

import { Request, Response, NextFunction } from 'express';
import { getDb, saveDb } from '../db/client';
import { logger } from '../db/logger';

/** sql.js value type — matches what sql.js returns from query results. */
type SqlValue = string | number | Uint8Array | null;

/**
 * Extracts a human-readable error message from an unknown error.
 * @param error - The caught error value.
 * @returns A string message suitable for logging.
 */
function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// ─── List all saved trips (summary only) ────────────────────────────────────

/**
 * Handles GET /api/trips.
 * Returns a paginated list of saved trips ordered by creation date (newest first).
 * Only returns summary fields for list views.
 *
 * @param _req - Express Request (unused).
 * @param res - Express Response.
 * @param next - Express NextFunction for error forwarding.
 */
export function listTrips(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const db = getDb();

    const results = db.exec(
      `SELECT id, destination, days, vibe, created_at
       FROM trips
       ORDER BY created_at DESC
       LIMIT 50`
    );

    const trips =
      results.length > 0
        ? results[0].values.map((row: SqlValue[]) => ({
            id: row[0],
            destination: row[1],
            days: row[2],
            vibe: row[3],
            created_at: row[4],
          }))
        : [];

    res.json({ trips });
  } catch (error: unknown) {
    logger.error('Failed to list trips', { error: getErrorMessage(error) });
    next(error);
  }
}

// ─── Get a single trip by ID ────────────────────────────────────────────────

/**
 * Handles GET /api/trips/:id.
 * Returns the full trip record including parsed itinerary, weather,
 * and constraint_log for the specified trip ID.
 *
 * @param req - Express Request with `id` route parameter.
 * @param res - Express Response.
 * @param next - Express NextFunction for error forwarding.
 */
export function getTripById(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const { id } = req.params;
    const db = getDb();

    const results = db.exec('SELECT * FROM trips WHERE id = ?', [id]);

    if (results.length === 0 || results[0].values.length === 0) {
      res.status(404).json({ error: 'Trip not found' });
      return;
    }

    const row = results[0].values[0];
    const columns = results[0].columns;

    // Build object from columns + values using a Map for O(1) lookup
    const tripMap = new Map<string, SqlValue>();
    columns.forEach((col: string, i: number) => {
      tripMap.set(col, row[i]);
    });

    // Parse JSON fields for the client
    res.json({
      id: tripMap.get('id'),
      destination: tripMap.get('destination'),
      days: tripMap.get('days'),
      vibe: tripMap.get('vibe'),
      preferences: JSON.parse(String(tripMap.get('preferences') ?? '[]')),
      budget_per_day: tripMap.get('budget_per_day'),
      created_at: tripMap.get('created_at'),
      itinerary: JSON.parse(String(tripMap.get('itinerary_json') ?? '{}')),
      weather: JSON.parse(String(tripMap.get('weather_json') ?? '{}')),
      constraint_log: JSON.parse(String(tripMap.get('constraint_log') ?? '[]')),
    });
  } catch (error: unknown) {
    logger.error('Failed to get trip', { error: getErrorMessage(error) });
    next(error);
  }
}

// ─── Delete a trip ──────────────────────────────────────────────────────────

/**
 * Handles DELETE /api/trips/:id.
 * Removes a trip record from the database and persists the change.
 *
 * @param req - Express Request with `id` route parameter.
 * @param res - Express Response.
 * @param next - Express NextFunction for error forwarding.
 */
export function deleteTrip(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const { id } = req.params;
    const db = getDb();

    // Check if trip exists before deleting
    const check = db.exec('SELECT id FROM trips WHERE id = ?', [id]);
    if (check.length === 0 || check[0].values.length === 0) {
      res.status(404).json({ error: 'Trip not found' });
      return;
    }

    db.run('DELETE FROM trips WHERE id = ?', [id]);
    saveDb();

    logger.info('Trip deleted', { tripId: id });
    res.json({ success: true });
  } catch (error: unknown) {
    logger.error('Failed to delete trip', { error: getErrorMessage(error) });
    next(error);
  }
}
