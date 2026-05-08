/**
 * @module db/schema
 * @description Database schema initialization for the trips table.
 * Creates the table and optimized indexes if they do not already exist.
 */

import { getDb, saveDb } from './client';
import { logger } from './logger';

// ─── Schema Initialization ──────────────────────────────────────────────────

/**
 * Creates the `trips` table and associated indexes if they do not exist.
 * Indexes are designed for the most common query patterns:
 * - Listing trips by creation date (descending)
 * - Filtering trips by destination
 * - Filtering trips by vibe for experience_personalization analytics
 */
export function initializeSchema(): void {
  const db = getDb();

  db.run(`
    CREATE TABLE IF NOT EXISTS trips (
      id                TEXT PRIMARY KEY,
      destination       TEXT NOT NULL,
      days              INTEGER NOT NULL,
      vibe              TEXT NOT NULL,
      preferences       TEXT NOT NULL DEFAULT '[]',
      budget_per_day    INTEGER DEFAULT 0,
      created_at        DATETIME DEFAULT (datetime('now')),
      itinerary_json    TEXT NOT NULL,
      weather_json      TEXT NOT NULL DEFAULT '{}',
      constraint_log    TEXT NOT NULL DEFAULT '[]'
    )
  `);

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_trips_created_at
      ON trips(created_at DESC)
  `);

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_trips_destination
      ON trips(destination)
  `);

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_trips_vibe
      ON trips(vibe)
  `);

  saveDb();
  logger.info('Database schema initialized');
}
