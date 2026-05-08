/**
 * @module middleware/validate
 * @description Zod-based request validation middleware and schema definitions.
 * Every incoming API request is validated against a strict Zod schema
 * before reaching the controller. Invalid payloads receive a 400 response
 * with field-level error details.
 */

import { z, ZodSchema } from 'zod';
import { Request, Response, NextFunction } from 'express';
import type { ValidatedQueryRequest } from '../types';

// ─── Zod Validation Middleware Factory ──────────────────────────────────────

/**
 * Creates an Express middleware that validates `req.body` against a Zod schema.
 * On success, replaces `req.body` with the parsed (sanitized + defaulted) data.
 * On failure, returns a 400 JSON response with field-level error details.
 *
 * @param schema - A Zod schema to validate the request body against.
 * @returns Express middleware function.
 */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      res.status(400).json({
        error: 'Validation failed',
        details: fieldErrors,
      });
      return;
    }

    // Replace body with parsed/sanitized data
    req.body = result.data;
    next();
  };
}

/**
 * Creates an Express middleware that validates `req.query` against a Zod schema.
 * On success, attaches parsed data to `req.validatedQuery` via typed extension.
 * On failure, returns a 400 JSON response with field-level error details.
 *
 * @param schema - A Zod schema to validate query parameters against.
 * @returns Express middleware function.
 */
export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      res.status(400).json({
        error: 'Invalid query parameters',
        details: fieldErrors,
      });
      return;
    }

    // Attach validated data using typed extension
    (req as Request & ValidatedQueryRequest).validatedQuery = result.data as Record<string, unknown>;
    next();
  };
}

// ─── Zod Schemas for API Endpoints ──────────────────────────────────────────

/** Typed schema for a single weather forecast object (used in refine). */
const weatherForecastSchema = z.object({
  date: z.string(),
  condition: z.string(),
  wmo_code: z.number().int(),
  temp_high_c: z.number(),
  temp_low_c: z.number(),
  precipitation_mm: z.number(),
  wind_speed_kmh: z.number(),
  is_severe: z.boolean(),
});

/** Typed schema for a single activity within a day plan. */
const activitySchema = z.object({
  time: z.string(),
  end_time: z.string(),
  activity: z.string(),
  location: z.string(),
  description: z.string(),
  cost_estimate_usd: z.string(),
  budget_tier: z.string(),
  transport_to: z.string(),
  duration_minutes: z.number().int(),
  indoor_outdoor: z.string(),
  accessibility_friendly: z.boolean(),
  best_weather: z.array(z.string()),
  avoid_weather: z.array(z.string()),
  weather_note: z.string(),
  reasoning: z.string(),
  booking_required: z.boolean(),
  tags: z.array(z.string()),
});

/** Typed schema for a single day plan (used in refine request). */
const dayPlanSchema = z.object({
  day: z.number().int(),
  date: z.string(),
  theme: z.string(),
  weather: weatherForecastSchema,
  activities: z.array(activitySchema),
  day_total_cost_usd: z.string(),
});

/**
 * Zod schema for POST /api/trips/generate.
 * Validates the trip generation request body.
 * - `lat`/`lon` are optional; if omitted, the server auto-geocodes from `destination`.
 * - `budget` is accepted as an alias for `budget_per_day_usd` for frontend compatibility.
 * - `dynamic_constraint` supports real-time re-planning during generation.
 */
export const generateTripSchema = z.object({
  destination: z
    .string()
    .trim()
    .min(2, 'Destination must be at least 2 characters')
    .max(200, 'Destination is too long'),
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),
  days: z
    .number()
    .int()
    .min(1, 'Minimum 1 day')
    .max(14, 'Maximum 14 days'),
  vibe: z.string().trim().min(1).default('cultural'),
  preferences: z
    .array(z.string().trim().max(50))
    .max(15, 'Too many preferences')
    .default([]),
  budget_per_day_usd: z
    .number()
    .min(0)
    .max(10000)
    .optional(),
  budget: z
    .number()
    .min(0)
    .max(100000)
    .optional(),
  group_size: z
    .number()
    .int()
    .min(1)
    .max(20)
    .default(1),
  accessibility_required: z.boolean().default(false),
  dynamic_constraint: z
    .string()
    .trim()
    .max(500, 'Constraint text too long')
    .optional(),
});

/**
 * Zod schema for POST /api/trips/refine (SSE).
 * Validates the real_time_replanning request body with fully typed
 * itinerary and weather arrays (no `z.any()`).
 */
export const refineTripSchema = z.object({
  trip_id: z.string().trim().min(1),
  itinerary: z.array(dayPlanSchema).min(1, 'Itinerary must have at least 1 day'),
  constraint: z
    .string()
    .trim()
    .min(3, 'Constraint must be at least 3 characters')
    .max(500, 'Constraint text too long'),
  weather: z.array(weatherForecastSchema).optional(),
});

/**
 * Zod schema for GET /api/weather query parameters.
 * Validates that a destination string is provided.
 */
export const weatherQuerySchema = z.object({
  destination: z
    .string()
    .trim()
    .min(2, 'Destination must be at least 2 characters')
    .max(200, 'Destination too long'),
});
