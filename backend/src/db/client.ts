/**
 * @module db/client
 * @description SQLite connection manager using sql.js (pure JS/WASM).
 * Provides a serverless-compatible in-memory database with file persistence.
 * On Google Cloud Run, the data directory is ephemeral per container instance.
 */

import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { logger } from './logger';

// ─── SQLite Connection via sql.js (pure JS, no native deps) ────────────────

/** Absolute path to the SQLite database file. */
const DB_PATH = path.resolve(__dirname, '../../data/trips.db');

/** Singleton database instance (null until initDb is called). */
let db: SqlJsDatabase | null = null;

/**
 * Initializes the sql.js SQLite database.
 * Loads an existing database file from disk if present,
 * otherwise creates a new in-memory database.
 * @returns The initialized SqlJsDatabase instance.
 */
export async function initDb(): Promise<SqlJsDatabase> {
  if (db) return db;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    logger.info(`SQLite loaded from ${DB_PATH}`);
  } else {
    db = new SQL.Database();
    logger.info('SQLite created (new database)');
  }

  return db;
}

/**
 * Returns the active database instance.
 * @throws {Error} If the database has not been initialized via initDb().
 * @returns The active SqlJsDatabase instance.
 */
export function getDb(): SqlJsDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return db;
}

/**
 * Persists the in-memory database to disk.
 * Creates the data directory if it does not exist.
 */
export function saveDb(): void {
  if (!db) return;

  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
  logger.debug('Database saved to disk');
}

/**
 * Gracefully closes the database connection and persists data.
 * Called during server shutdown.
 */
export function closeDb(): void {
  if (db) {
    saveDb();
    db.close();
    db = null;
    logger.info('SQLite connection closed');
  }
}
