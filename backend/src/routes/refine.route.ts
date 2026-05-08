/**
 * @module routes/refine
 * @description Route definitions for real_time_replanning via SSE.
 * POST /api/trips/refine — Refines an existing itinerary with a dynamic constraint.
 */

import { Router } from 'express';
import { refineTrip } from '../controllers/refine.controller';
import { refineLimiter } from '../middleware/rateLimiter';
import { validateBody, refineTripSchema } from '../middleware/validate';

/** Router for itinerary refinement (SSE) endpoints. */
const router = Router();

/**
 * POST /
 * Rate-limited → Zod-validated → SSE-streamed real_time_replanning.
 */
router.post(
  '/',
  refineLimiter,
  validateBody(refineTripSchema),
  refineTrip
);

export default router;
