/**
 * @module __tests__/gemini.service
 * @description Unit tests for the Gemini service prompt builder.
 */

import { buildUserPrompt } from '../gemini.service';
import type { GenerateTripRequest, WeatherForecast } from '../../types';

describe('buildUserPrompt', () => {
  const baseRequest: GenerateTripRequest = {
    destination: 'Tokyo, Japan',
    lat: 35.68,
    lon: 139.69,
    days: 3,
    vibe: 'cultural',
    preferences: ['TEMPLES', 'SUSHI'],
    budget_per_day_usd: 100,
    group_size: 2,
    accessibility_required: false,
  };

  const sampleWeather: WeatherForecast[] = [
    {
      date: '2026-05-10',
      condition: 'Partly Cloudy',
      wmo_code: 2,
      temp_high_c: 25,
      temp_low_c: 18,
      precipitation_mm: 0,
      wind_speed_kmh: 10,
      is_severe: false,
    },
  ];

  it('should include destination and days in the prompt', () => {
    const prompt = buildUserPrompt(baseRequest, sampleWeather);
    expect(prompt).toContain('Tokyo, Japan');
    expect(prompt).toContain('3-day');
  });

  it('should include traveler profile details', () => {
    const prompt = buildUserPrompt(baseRequest, sampleWeather);
    expect(prompt).toContain('cultural');
    expect(prompt).toContain('TEMPLES, SUSHI');
    expect(prompt).toContain('$100');
    expect(prompt).toContain('2 person(s)');
  });

  it('should include weather data when provided', () => {
    const prompt = buildUserPrompt(baseRequest, sampleWeather);
    expect(prompt).toContain('Partly Cloudy');
    expect(prompt).toContain('25°C');
  });

  it('should handle empty weather array gracefully', () => {
    const prompt = buildUserPrompt(baseRequest, []);
    expect(prompt).toContain('No weather data available');
  });

  it('should include dynamic constraint when provided', () => {
    const reqWithConstraint: GenerateTripRequest = {
      ...baseRequest,
      dynamic_constraint: 'it started raining heavily',
    };
    const prompt = buildUserPrompt(reqWithConstraint, sampleWeather);
    expect(prompt).toContain('it started raining heavily');
  });

  it('should show "None" when no dynamic constraint', () => {
    const prompt = buildUserPrompt(baseRequest, sampleWeather);
    expect(prompt).toContain('None');
  });
});
