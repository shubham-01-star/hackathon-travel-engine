/**
 * @module routes/weather
 * @description Route definitions for weather data proxy.
 * GET /api/weather?destination=<string> — Fetches weather forecasts.
 */

import { Router } from 'express';
import { getWeather } from '../controllers/weather.controller';
import { weatherLimiter } from '../middleware/rateLimiter';
import { validateQuery, weatherQuerySchema } from '../middleware/validate';

/** Router for weather forecast endpoints. */
const router = Router();

/** GET / — Rate-limited, Zod-validated weather forecast proxy. */
router.get('/', weatherLimiter, validateQuery(weatherQuerySchema), getWeather);

export default router;
