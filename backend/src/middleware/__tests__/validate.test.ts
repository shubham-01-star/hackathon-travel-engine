/**
 * @module __tests__/validate
 * @description Unit tests for Zod validation schemas.
 */

import { generateTripSchema, refineTripSchema } from '../validate';

describe('generateTripSchema', () => {
  it('should pass with a valid minimal payload', () => {
    const result = generateTripSchema.safeParse({
      destination: 'Paris',
      days: 5,
    });
    expect(result.success).toBe(true);
  });

  it('should fail if destination is missing', () => {
    const result = generateTripSchema.safeParse({ days: 5 });
    expect(result.success).toBe(false);
  });

  it('should fail if days is less than 1', () => {
    const result = generateTripSchema.safeParse({
      destination: 'Paris',
      days: 0,
    });
    expect(result.success).toBe(false);
  });

  it('should fail if days exceeds 14', () => {
    const result = generateTripSchema.safeParse({
      destination: 'Paris',
      days: 15,
    });
    expect(result.success).toBe(false);
  });

  it('should accept optional budget_per_day_usd', () => {
    const result = generateTripSchema.safeParse({
      destination: 'Tokyo',
      days: 3,
      budget_per_day_usd: 150,
    });
    expect(result.success).toBe(true);
  });

  it('should accept optional dynamic_constraint', () => {
    const result = generateTripSchema.safeParse({
      destination: 'London',
      days: 2,
      dynamic_constraint: 'it is raining',
    });
    expect(result.success).toBe(true);
  });
});

describe('refineTripSchema', () => {
  const validDay = {
    day: 1,
    date: '2026-05-10',
    theme: 'Art & History',
    weather: {
      date: '2026-05-10',
      condition: 'Clear Sky',
      wmo_code: 0,
      temp_high_c: 25,
      temp_low_c: 18,
      precipitation_mm: 0,
      wind_speed_kmh: 10,
      is_severe: false,
    },
    activities: [{
      time: '09:00',
      end_time: '11:00',
      activity: 'Museum Visit',
      location: 'Louvre',
      description: 'Visit the Louvre museum',
      cost_estimate_usd: '20',
      budget_tier: 'mid',
      transport_to: 'metro',
      duration_minutes: 120,
      indoor_outdoor: 'indoor',
      accessibility_friendly: true,
      best_weather: ['any'],
      avoid_weather: [],
      weather_note: 'Indoor, unaffected',
      reasoning: 'Fits cultural vibe',
      booking_required: true,
      tags: ['culture', 'art'],
    }],
    day_total_cost_usd: '20',
  };

  it('should pass with valid refine payload', () => {
    const result = refineTripSchema.safeParse({
      trip_id: 'abc-123',
      itinerary: [validDay],
      constraint: 'It started raining',
    });
    expect(result.success).toBe(true);
  });

  it('should fail if constraint is too short', () => {
    const result = refineTripSchema.safeParse({
      trip_id: 'abc-123',
      itinerary: [validDay],
      constraint: 'Hi',
    });
    expect(result.success).toBe(false);
  });
});
