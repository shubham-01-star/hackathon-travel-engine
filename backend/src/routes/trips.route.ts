/**
 * @module routes/trips
 * @description CRUD route definitions for saved trip records.
 * GET /api/trips — List all trips.
 * GET /api/trips/:id — Get a specific trip.
 * DELETE /api/trips/:id — Delete a trip.
 */

import { Router } from 'express';
import { listTrips, getTripById, deleteTrip } from '../controllers/trips.controller';
import { generalLimiter } from '../middleware/rateLimiter';

/** Router for trip CRUD endpoints. */
const router = Router();

/** GET / — List all saved trips (summary). */
router.get('/', generalLimiter, listTrips);

/** GET /:id — Get a specific trip by ID (full detail). */
router.get('/:id', generalLimiter, getTripById);

/** DELETE /:id — Delete a saved trip. */
router.delete('/:id', generalLimiter, deleteTrip);

export default router;
