// ─── Dynamic Travel & Experience Engine — Core Type Definitions ──────────────

/**
 * Supported travel vibe styles for itinerary personalization.
 * The backend accepts any string to allow frontend flexibility,
 * but these are the canonical values used in prompts.
 */
export type TripVibe =
  | 'adventure'
  | 'luxury'
  | 'cultural'
  | 'foodie'
  | 'budget'
  | 'wellness';

/** Budget tier classification for individual activities. */
export type BudgetTier = 'free' | 'budget' | 'mid' | 'luxury';

/** Mode of transport between activities. */
export type TransportMode =
  | 'walking'
  | 'taxi'
  | 'metro'
  | 'bus'
  | 'car'
  | 'bike'
  | 'boat';

/** Whether an activity takes place indoors, outdoors, or both. */
export type IndoorOutdoor = 'indoor' | 'outdoor' | 'both';

// ─── API Request Shapes ───────────────────────────────────────────────────────

/**
 * Request body for POST /api/trips/generate.
 * Represents the full set of user-provided travel parameters
 * used to generate a personalized itinerary via Gemini.
 */
export interface GenerateTripRequest {
  /** Target travel destination (city, region, or landmark). */
  destination: string;
  /** Latitude for weather lookup (auto-geocoded if omitted). */
  lat: number;
  /** Longitude for weather lookup (auto-geocoded if omitted). */
  lon: number;
  /** Number of travel days (1–14). */
  days: number;
  /** Desired trip vibe/mood for experience personalization. */
  vibe: string;
  /** User-selected preference tags (e.g., "FIRST CLASS", "LOCAL FOOD"). */
  preferences: string[];
  /** Daily per-person budget in USD for cost-aware planning. */
  budget_per_day_usd: number;
  /** Number of travelers in the group. */
  group_size: number;
  /** Whether accessibility-friendly venues are required. */
  accessibility_required: boolean;
  /** Real-time dynamic constraint for live re-planning (e.g., "it started raining"). */
  dynamic_constraint?: string;
}

/**
 * Request body for POST /api/trips/refine (SSE endpoint).
 * Used for real-time re-planning with a new dynamic constraint.
 */
export interface RefineTripRequest {
  /** UUID of the existing trip being refined. */
  trip_id: string;
  /** Current itinerary to be adapted. */
  itinerary: DayPlan[];
  /** The new real-time constraint driving re-planning. */
  constraint: string;
  /** Optional updated weather data for weather-adaptive refinement. */
  weather?: WeatherForecast[];
}

// ─── Weather ──────────────────────────────────────────────────────────────────

/** Result from geocoding a destination string to coordinates. */
export interface GeocodingResult {
  /** Human-readable place name returned by the geocoder. */
  display_name: string;
  /** Latitude in decimal degrees. */
  lat: number;
  /** Longitude in decimal degrees. */
  lon: number;
}

/** Single-day weather forecast from the Open-Meteo API. */
export interface WeatherForecast {
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  /** Human-readable weather condition (e.g., "Partly Cloudy"). */
  condition: string;
  /** WMO weather interpretation code. */
  wmo_code: number;
  /** Daily high temperature in Celsius. */
  temp_high_c: number;
  /** Daily low temperature in Celsius. */
  temp_low_c: number;
  /** Total precipitation in millimeters. */
  precipitation_mm: number;
  /** Maximum wind speed in km/h. */
  wind_speed_kmh: number;
  /** Whether conditions are classified as severe (thunderstorm, heavy snow, etc.). */
  is_severe: boolean;
}

/** Full weather response including geocoded location and multi-day forecast. */
export interface WeatherResponse {
  /** Geocoded destination name. */
  destination: string;
  /** Latitude used for the forecast lookup. */
  lat: number;
  /** Longitude used for the forecast lookup. */
  lon: number;
  /** Array of daily weather forecasts. */
  forecasts: WeatherForecast[];
}

// ─── Itinerary ────────────────────────────────────────────────────────────────

/** A single scheduled activity within a day plan. */
export interface Activity {
  /** Start time in HH:MM format. */
  time: string;
  /** End time in HH:MM format. */
  end_time: string;
  /** Name of the activity. */
  activity: string;
  /** Specific venue or address. */
  location: string;
  /** Detailed description of the experience. */
  description: string;
  /** Estimated cost per person in USD (as string for display). */
  cost_estimate_usd: string;
  /** Budget classification for this activity. */
  budget_tier: string;
  /** How the traveler gets to this activity. */
  transport_to: string;
  /** Duration of the activity in minutes. */
  duration_minutes: number;
  /** Whether the activity is indoor, outdoor, or both. */
  indoor_outdoor: string;
  /** Whether the venue is accessibility-friendly. */
  accessibility_friendly: boolean;
  /** Weather conditions ideal for this activity. */
  best_weather: string[];
  /** Weather conditions that should avoid this activity. */
  avoid_weather: string[];
  /** How current weather affects this activity choice. */
  weather_note: string;
  /** AI reasoning for why this activity was selected (experience_personalization). */
  reasoning: string;
  /** Whether advance booking is required. */
  booking_required: boolean;
  /** Categorization tags for the activity. */
  tags: string[];
}

/** A complete plan for a single day including weather and activities. */
export interface DayPlan {
  /** Day number (1-indexed). */
  day: number;
  /** ISO date string (YYYY-MM-DD). */
  date: string;
  /** Thematic label for the day (e.g., "Art & History"). */
  theme: string;
  /** Weather forecast for this specific day. */
  weather: WeatherForecast;
  /** Ordered list of activities for the day. */
  activities: Activity[];
  /** Total estimated cost for all activities this day. */
  day_total_cost_usd: string;
}

/** High-level summary of the generated trip. */
export interface TripSummary {
  /** Destination name. */
  destination: string;
  /** Total number of days in the itinerary. */
  total_days: number;
  /** Selected travel vibe for experience_personalization. */
  vibe: string;
  /** Total estimated trip budget in USD. */
  estimated_total_budget_usd: string;
  /** Note about local currency and exchange rates. */
  currency_note: string;
  /** Brief weather summary across the trip period. */
  weather_summary: string;
  /** Who this trip is best suited for. */
  best_for: string[];
  /** Top must-do experiences/highlights. */
  highlights: string[];
}

/**
 * Complete itinerary response from Gemini structured output.
 * This is the core data structure for the Dynamic Travel & Experience Engine.
 */
export interface ItineraryResponse {
  /** High-level trip summary with experience_personalization metadata. */
  trip_summary: TripSummary;
  /** Day-by-day itinerary with weather_adaptation applied. */
  itinerary: DayPlan[];
  /** Weather adaptation summary — how weather influenced the plan. */
  weather_adaptation?: string;
}

// ─── Saved Trip (DB Row) ──────────────────────────────────────────────────────

/** Shape of a full trip row stored in the SQLite database. */
export interface SavedTrip {
  /** UUID primary key. */
  id: string;
  /** Destination string. */
  destination: string;
  /** Number of trip days. */
  days: number;
  /** Selected vibe. */
  vibe: string;
  /** JSON-serialized preferences array. */
  preferences: string;
  /** Daily budget in USD. */
  budget_per_day: number;
  /** ISO timestamp of creation. */
  created_at: string;
  /** JSON-serialized ItineraryResponse. */
  itinerary_json: string;
  /** JSON-serialized weather forecasts. */
  weather_json: string;
  /** JSON-serialized array of applied constraints. */
  constraint_log: string;
}

/** Lightweight trip summary for list views. */
export interface SavedTripListItem {
  /** UUID primary key. */
  id: string;
  /** Destination string. */
  destination: string;
  /** Number of trip days. */
  days: number;
  /** Selected vibe. */
  vibe: string;
  /** ISO timestamp of creation. */
  created_at: string;
}

// ─── HTTP Error ───────────────────────────────────────────────────────────────

/**
 * Custom error class with HTTP status code.
 * Used by controllers to signal specific HTTP responses
 * without leaking internal details to the client.
 */
export class HttpError extends Error {
  /** HTTP status code (e.g., 400, 404, 500). */
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

/**
 * Express Request extension with typed validated query data.
 * Used after `validateQuery` middleware to safely access parsed query params.
 */
export interface ValidatedQueryRequest {
  /** Parsed and validated query parameters. */
  validatedQuery: Record<string, unknown>;
}
