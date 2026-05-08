/**
 * @module services/weather
 * @description Weather and geocoding service for the Dynamic Travel & Experience Engine.
 * Provides real-time weather forecasts via the Open-Meteo API and
 * destination geocoding via the Nominatim (OpenStreetMap) API.
 * This data powers the weather_adaptation feature of the itinerary engine.
 *
 * @see {@link https://open-meteo.com/en/docs} Open-Meteo API Documentation
 * @see {@link https://nominatim.org/release-docs/develop/api/Search/} Nominatim API
 */

import { GeocodingResult, WeatherForecast, WeatherResponse } from '../types';
import { logger } from '../db/logger';

// ─── WMO Weather Code → Human Label Mapping ────────────────────────────────

/**
 * Lookup table mapping WMO weather interpretation codes to human-readable
 * labels and severity classification.
 * @see {@link https://www.nodc.noaa.gov/archive/arc0021/0002199/1.1/data/0-data/HTML/WMO-CODE/WMO4677.HTM}
 */
const WMO_CODES: Record<number, { label: string; severe: boolean }> = {
  0: { label: 'Clear Sky', severe: false },
  1: { label: 'Mainly Clear', severe: false },
  2: { label: 'Partly Cloudy', severe: false },
  3: { label: 'Overcast', severe: false },
  45: { label: 'Fog', severe: false },
  48: { label: 'Depositing Rime Fog', severe: false },
  51: { label: 'Light Drizzle', severe: false },
  53: { label: 'Moderate Drizzle', severe: false },
  55: { label: 'Dense Drizzle', severe: false },
  56: { label: 'Freezing Drizzle (Light)', severe: false },
  57: { label: 'Freezing Drizzle (Dense)', severe: true },
  61: { label: 'Slight Rain', severe: false },
  63: { label: 'Moderate Rain', severe: false },
  65: { label: 'Heavy Rain', severe: true },
  66: { label: 'Light Freezing Rain', severe: false },
  67: { label: 'Heavy Freezing Rain', severe: true },
  71: { label: 'Slight Snowfall', severe: false },
  73: { label: 'Moderate Snowfall', severe: false },
  75: { label: 'Heavy Snowfall', severe: true },
  77: { label: 'Snow Grains', severe: false },
  80: { label: 'Slight Rain Showers', severe: false },
  81: { label: 'Moderate Rain Showers', severe: false },
  82: { label: 'Violent Rain Showers', severe: true },
  85: { label: 'Slight Snow Showers', severe: false },
  86: { label: 'Heavy Snow Showers', severe: true },
  95: { label: 'Thunderstorm', severe: true },
  96: { label: 'Thunderstorm with Slight Hail', severe: true },
  99: { label: 'Thunderstorm with Heavy Hail', severe: true },
};

/**
 * Resolves a WMO weather code to a human-readable label and severity flag.
 * Returns a default "Unknown" label for unrecognized codes.
 *
 * @param code - WMO weather interpretation code.
 * @returns Object with `label` and `severe` boolean.
 */
export function getWeatherInfo(code: number): { label: string; severe: boolean } {
  return WMO_CODES[code] ?? { label: 'Unknown', severe: false };
}

// ─── Geocoding (Nominatim / OSM) ───────────────────────────────────────────

/**
 * Geocodes a destination string to geographic coordinates using the
 * Nominatim (OpenStreetMap) API. Returns the top result.
 *
 * @param destination - A place name or address string (e.g., "Paris, France").
 * @returns The geocoding result with display_name, lat, and lon.
 * @throws {Error} If the API call fails or no results are found.
 */
export async function geocodeDestination(
  destination: string
): Promise<GeocodingResult> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', destination);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', '1');
  url.searchParams.set('addressdetails', '0');

  const response = await fetch(url.toString(), {
    headers: {
      'User-Agent': 'TravelEngine/1.0 (hackathon project)',
    },
  });

  if (!response.ok) {
    throw new Error(`Geocoding failed: ${response.status} ${response.statusText}`);
  }

  const results = (await response.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
  }>;

  if (results.length === 0) {
    throw new Error(`No geocoding results for "${destination}"`);
  }

  const top = results[0];
  return {
    display_name: top.display_name,
    lat: parseFloat(top.lat),
    lon: parseFloat(top.lon),
  };
}

// ─── Weather Fetch (Open-Meteo) ─────────────────────────────────────────────

/**
 * Fetches a 7-day weather forecast from the Open-Meteo API for the given
 * coordinates. Used to power weather_adaptation in itinerary generation.
 *
 * @param lat - Latitude in decimal degrees.
 * @param lon - Longitude in decimal degrees.
 * @param destination - Human-readable destination name for logging.
 * @returns WeatherResponse with destination metadata and daily forecasts.
 * @throws {Error} If the Open-Meteo API call fails.
 */
export async function fetchWeather(
  lat: number,
  lon: number,
  destination: string
): Promise<WeatherResponse> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', lat.toString());
  url.searchParams.set('longitude', lon.toString());
  url.searchParams.set('daily', [
    'weathercode',
    'temperature_2m_max',
    'temperature_2m_min',
    'precipitation_sum',
    'windspeed_10m_max',
  ].join(','));
  url.searchParams.set('forecast_days', '7');
  url.searchParams.set('timezone', 'auto');

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`Weather API failed: ${response.status} ${response.statusText}`);
  }

  const data = (await response.json()) as {
    daily: {
      time: string[];
      weathercode: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_sum: number[];
      windspeed_10m_max: number[];
    };
  };

  const forecasts: WeatherForecast[] = data.daily.time.map((date, i) => {
    const wmoCode = data.daily.weathercode[i];
    const info = getWeatherInfo(wmoCode);
    return {
      date,
      condition: info.label,
      wmo_code: wmoCode,
      temp_high_c: Math.round(data.daily.temperature_2m_max[i]),
      temp_low_c: Math.round(data.daily.temperature_2m_min[i]),
      precipitation_mm: Math.round(data.daily.precipitation_sum[i] * 10) / 10,
      wind_speed_kmh: Math.round(data.daily.windspeed_10m_max[i]),
      is_severe: info.severe,
    };
  });

  logger.info(`Weather fetched for ${destination} (${lat}, ${lon}): ${forecasts.length} days`);

  return {
    destination,
    lat,
    lon,
    forecasts,
  };
}

// ─── Combined: Destination String → Weather ─────────────────────────────────

/**
 * Convenience function that geocodes a destination and fetches weather in one call.
 *
 * @param destination - A place name or address string.
 * @returns WeatherResponse with geocoded coordinates and forecasts.
 */
export async function getWeatherForDestination(
  destination: string
): Promise<WeatherResponse> {
  const geo = await geocodeDestination(destination);
  return fetchWeather(geo.lat, geo.lon, geo.display_name);
}
