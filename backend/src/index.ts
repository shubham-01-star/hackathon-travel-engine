/**
 * @module index
 * @description Entry point for the Dynamic Travel & Experience Engine backend.
 * Bootstraps Express with security middleware, API routes, and graceful shutdown.
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';

import { config } from './config/env';
import { logger } from './db/logger';
import { initDb, closeDb } from './db/client';
import { initializeSchema } from './db/schema';
import { errorHandler } from './middleware/errorHandler';

// Routes
import weatherRoute from './routes/weather.route';
import planRoute from './routes/plan.route';
import refineRoute from './routes/refine.route';
import tripsRoute from './routes/trips.route';

/**
 * Bootstrap the Express application:
 * 1. Create data directory
 * 2. Initialize SQLite via sql.js
 * 3. Configure Express middleware stack
 * 4. Mount API routes
 * 5. Start listening and register graceful shutdown
 */
async function main(): Promise<void> {
  // 1. Ensure data directory exists
  const dataDir = path.resolve(__dirname, '../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    logger.info(`Created data directory: ${dataDir}`);
  }

  // 2. Initialize SQLite (async for sql.js WASM loading)
  await initDb();
  initializeSchema();

  // 3. Create Express app
  const app = express();
  app.set('trust proxy', 1);

  // ── X-Request-ID for traceability ───────────────────────────────────
  app.use((_req, res, next) => {
    const requestId = randomUUID();
    res.setHeader('X-Request-ID', requestId);
    next();
  });

  // ── Security Headers ─────────────────────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // ── CORS ─────────────────────────────────────────────────────────────
  app.use(
    cors({
      origin:
        config.NODE_ENV === 'production'
          ? true
          : [config.FRONTEND_URL, 'http://localhost:5173', 'http://localhost:3001'],
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // ── Body Parsing ─────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // ── Request Logging ──────────────────────────────────────────────────
  app.use(
    morgan('short', {
      stream: {
        write: (message: string) => logger.info(message.trim()),
      },
    })
  );

  // ── API Routes ───────────────────────────────────────────────────────
  app.use('/api/weather', weatherRoute);
  app.use('/api/trips', planRoute);
  app.use('/api/trips/refine', refineRoute);
  app.use('/api/trips', tripsRoute);

  // ── Health Check ─────────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      env: config.NODE_ENV,
    });
  });

  // ── Serve Frontend (Production) ──────────────────────────────────────
  const publicDir = path.resolve(__dirname, '../public');
  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(publicDir, 'index.html'));
    });
    logger.info(`Serving static frontend from: ${publicDir}`);
  }

  // ── Global Error Handler ─────────────────────────────────────────────
  app.use(errorHandler);

  // ── Start Server ─────────────────────────────────────────────────────
  const server = app.listen(config.PORT, () => {
    logger.info(`🚀 Travel Engine API on http://localhost:${config.PORT}`);
    logger.info(`   Environment: ${config.NODE_ENV}`);
  });

  /**
   * Gracefully shuts down the server and database connection.
   * @param signal - The POSIX signal that triggered shutdown.
   */
  function shutdown(signal: string): void {
    logger.info(`\n${signal} received. Shutting down gracefully...`);
    server.close(() => {
      closeDb();
      logger.info('Server closed.');
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('Fatal startup error:', message);
  process.exit(1);
});
