/**
 * @module controllers/plan
 * @description Controller for POST /api/trips/generate.
 * Orchestrates the trip generation pipeline:
 * 1. Auto-geocodes destination if lat/lon are not provided
 * 2. Fetches real-time weather data for weather_adaptation
 * 3. Generates a personalized itinerary via the Gemini AI service
 * 4. Persists the trip to SQLite
 * 5. Returns the complete itinerary with weather_adaptation metadata
 */

import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { generateItinerary } from '../services/gemini.service';
import { fetchWeather, geocodeDestination } from '../services/weather.service';
import { getDb, saveDb } from '../db/client';
import { logger } from '../db/logger';
import type { GenerateTripRequest, WeatherForecast } from '../types';

/**
 * Handles POST /api/trips/generate.
 * Accepts a validated trip request, auto-geocodes if needed,
 * fetches weather, generates an AI itinerary, saves to DB,
 * and returns the full itinerary response.
 *
 * @param req - Express Request with validated body from Zod middleware.
 * @param res - Express Response.
 * @param next - Express NextFunction for error forwarding.
 */
export async function planTrip(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;

    // ── Resolve lat/lon via geocoding if not provided ──────────────────
    let lat = body.lat as number | undefined;
    let lon = body.lon as number | undefined;

    if (lat == null || lon == null) {
      try {
        const geo = await geocodeDestination(body.destination as string);
        lat = geo.lat;
        lon = geo.lon;
        logger.info('Auto-geocoded destination', {
          destination: body.destination,
          lat,
          lon,
        });
      } catch (geoErr: unknown) {
        logger.warn('Geocoding failed, using defaults (0,0)', {
          error: geoErr instanceof Error ? geoErr.message : String(geoErr),
        });
        lat = 0;
        lon = 0;
      }
    }

    // ── Resolve budget: accept `budget` or `budget_per_day_usd` ───────
    const budgetPerDay = (body.budget_per_day_usd as number | undefined)
      ?? (body.budget as number | undefined)
      ?? 100;

    // ── Build the full request object for Gemini ──────────────────────
    const tripRequest: GenerateTripRequest = {
      destination: body.destination as string,
      lat,
      lon,
      days: body.days as number,
      vibe: (body.vibe as string) || 'cultural',
      preferences: (body.preferences as string[]) || [],
      budget_per_day_usd: budgetPerDay,
      group_size: (body.group_size as number) ?? 1,
      accessibility_required: (body.accessibility_required as boolean) ?? false,
      dynamic_constraint: body.dynamic_constraint as string | undefined,
    };

    // ── 1. Fetch real-time weather for weather_adaptation ─────────────
    let weatherForecasts: WeatherForecast[] = [];
    try {
      const weatherData = await fetchWeather(lat, lon, tripRequest.destination);
      weatherForecasts = weatherData.forecasts;
    } catch (weatherErr: unknown) {
      logger.warn('Weather fetch failed, proceeding without weather data', {
        error: weatherErr instanceof Error ? weatherErr.message : String(weatherErr),
      });
    }

    // ── 2. Generate itinerary via Gemini (experience_personalization) ──
    const itinerary = await generateItinerary(tripRequest, weatherForecasts);

    // ── 3. Save to SQLite ─────────────────────────────────────────────
    const tripId = uuidv4();
    const db = getDb();

    db.run(
      `INSERT INTO trips (id, destination, days, vibe, preferences, budget_per_day, itinerary_json, weather_json, constraint_log)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tripId,
        tripRequest.destination,
        tripRequest.days,
        tripRequest.vibe,
        JSON.stringify(tripRequest.preferences),
        tripRequest.budget_per_day_usd,
        JSON.stringify(itinerary),
        JSON.stringify(weatherForecasts),
        JSON.stringify(
          tripRequest.dynamic_constraint
            ? [tripRequest.dynamic_constraint]
            : []
        ),
      ]
    );

    saveDb();
    logger.info('Trip saved', { tripId, destination: tripRequest.destination });

    // ── 4. Return result with weather_adaptation metadata ─────────────
    const severeCount = weatherForecasts.filter((w) => w.is_severe).length;
    const weatherAdaptation = severeCount > 0
      ? `${severeCount} day(s) with severe weather detected — indoor alternatives applied.`
      : 'No severe weather — full outdoor itinerary available.';

    res.json({
      trip_id: tripId,
      ...itinerary,
      weather: weatherForecasts,
      weather_adaptation: weatherAdaptation,
    });
  } catch (error: unknown) {
    logger.error('Trip generation failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    next(error);
  }
}
