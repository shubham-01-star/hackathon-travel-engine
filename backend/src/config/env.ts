/**
 * @module config/env
 * @description Environment configuration validated via Zod.
 * All secrets are sourced exclusively from process.env — never hardcoded.
 * Supports Google Cloud Run's dynamic PORT assignment.
 */

import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

// ─── Environment Schema ──────────────────────────────────────────────────────

/** Zod schema for validating required environment variables at startup. */
const envSchema = z.object({
  /** Google Gemini API key — required for AI itinerary generation. */
  GEMINI_API_KEY: z
    .string()
    .min(1, 'GEMINI_API_KEY is required'),
  /** Server port — Cloud Run injects this dynamically. */
  PORT: z
    .string()
    .default('3001')
    .transform(Number),
  /** Runtime environment for conditional behavior. */
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  /** Allowed CORS origin for the frontend. */
  FRONTEND_URL: z
    .string()
    .default('http://localhost:5173'),
  /** Logging verbosity level. */
  LOG_LEVEL: z
    .enum(['error', 'warn', 'info', 'debug'])
    .default('info'),
});

/** Inferred type of the validated environment configuration. */
export type EnvConfig = z.infer<typeof envSchema>;

// ─── Validate & Export ───────────────────────────────────────────────────────

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

/** Validated and typed environment configuration singleton. */
export const config: EnvConfig = parsed.data;
