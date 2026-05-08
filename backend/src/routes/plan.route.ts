/**
 * @module routes/plan
 * @description Route definitions for trip generation via AI.
 * POST /api/trips/generate — Generates a personalized itinerary.
 */

import { Router } from 'express';
import { planTrip } from '../controllers/plan.controller';
import { generateLimiter } from '../middleware/rateLimiter';
import { validateBody, generateTripSchema } from '../middleware/validate';

/** Router for trip generation endpoints. */
const router = Router();

/**
 * POST /generate
 * Rate-limited → Zod-validated → AI itinerary generation.
 */
router.post(
  '/generate',
  generateLimiter,
  validateBody(generateTripSchema),
  planTrip
);

export default router;
