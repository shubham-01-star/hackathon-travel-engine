/**
 * @module __tests__/weather.service
 * @description Unit tests for the weather service WMO code mapping.
 */

import { getWeatherInfo } from '../weather.service';

describe('getWeatherInfo', () => {
  it('should return Clear Sky for WMO code 0', () => {
    const info = getWeatherInfo(0);
    expect(info.label).toBe('Clear Sky');
    expect(info.severe).toBe(false);
  });

  it('should return Thunderstorm as severe for WMO code 95', () => {
    const info = getWeatherInfo(95);
    expect(info.label).toBe('Thunderstorm');
    expect(info.severe).toBe(true);
  });

  it('should return Heavy Rain as severe for WMO code 65', () => {
    const info = getWeatherInfo(65);
    expect(info.label).toBe('Heavy Rain');
    expect(info.severe).toBe(true);
  });

  it('should return Slight Rain as non-severe for WMO code 61', () => {
    const info = getWeatherInfo(61);
    expect(info.label).toBe('Slight Rain');
    expect(info.severe).toBe(false);
  });

  it('should return Unknown for unrecognized WMO code', () => {
    const info = getWeatherInfo(999);
    expect(info.label).toBe('Unknown');
    expect(info.severe).toBe(false);
  });

  it('should return Fog as non-severe for WMO code 45', () => {
    const info = getWeatherInfo(45);
    expect(info.label).toBe('Fog');
    expect(info.severe).toBe(false);
  });
});
