/**
 * @module controllers/weather
 * @description Controller for GET /api/weather.
 * Proxies weather data from Open-Meteo via geocoded destination,
 * providing the frontend with real-time forecast data for weather_adaptation.
 */

import { Request, Response, NextFunction } from 'express';
import { getWeatherForDestination } from '../services/weather.service';
import { logger } from '../db/logger';
import type { ValidatedQueryRequest } from '../types';

/**
 * Handles GET /api/weather?destination=<string>.
 * Geocodes the destination and fetches a 7-day weather forecast
 * from the Open-Meteo API for weather_adaptation.
 *
 * @param req - Express Request with validated query params from Zod middleware.
 * @param res - Express Response.
 * @param next - Express NextFunction for error forwarding.
 */
export async function getWeather(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const validated = (req as Request & ValidatedQueryRequest).validatedQuery;
    const destination = validated?.destination as string | undefined;

    if (!destination) {
      res.status(400).json({ error: 'destination query parameter is required' });
      return;
    }

    const weatherData = await getWeatherForDestination(destination);
    res.json(weatherData);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('Weather fetch failed', { error: message });

    if (message.includes('No geocoding results')) {
      res.status(404).json({ error: message });
      return;
    }

    next(error);
  }
}
