/**
 * @module middleware/rateLimiter
 * @description Per-route rate limiting middleware using express-rate-limit.
 * Each endpoint category has its own limiter to prevent abuse
 * while allowing legitimate traffic through.
 */

import rateLimit from 'express-rate-limit';

// ─── Rate Limiters (per-route) ──────────────────────────────────────────────

/**
 * Rate limiter for the AI generation endpoint (POST /api/trips/generate).
 * Allows 10 requests per minute per IP address.
 */
export const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many trip generation requests. Please wait a moment.',
    retryAfterMs: 60000,
  },
});

/**
 * Rate limiter for the SSE refine endpoint (POST /api/trips/refine).
 * Allows 5 requests per minute per IP for real_time_replanning.
 */
export const refineLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many refine requests. Please wait a moment.',
    retryAfterMs: 60000,
  },
});

/**
 * Rate limiter for the weather proxy endpoint (GET /api/weather).
 * Allows 30 requests per minute per IP.
 */
export const weatherLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many weather requests. Please wait a moment.',
    retryAfterMs: 60000,
  },
});

/**
 * General-purpose rate limiter for CRUD endpoints.
 * Allows 60 requests per minute per IP.
 */
export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please slow down.',
    retryAfterMs: 60000,
  },
});
