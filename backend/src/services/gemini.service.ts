/**
 * @module services/gemini
 * @description AI itinerary generation and refinement service using Google Gemini.
 * Uses structured JSON output (responseSchema) to guarantee type-safe responses.
 * This is the core engine for experience_personalization and weather_adaptation.
 *
 * @see {@link https://ai.google.dev/gemini-api/docs} Google Gemini API Documentation
 */

import { GoogleGenAI, Type } from '@google/genai';
import { config } from '../config/env';
import { logger } from '../db/logger';
import type {
  GenerateTripRequest,
  WeatherForecast,
  ItineraryResponse,
  DayPlan,
} from '../types';

// ─── Gemini Client (Singleton) ──────────────────────────────────────────────

/** Authenticated Gemini SDK client, initialized once at module load. */
const ai = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] as const;

function isTransientGeminiError(error: unknown): boolean {
  const text = error instanceof Error ? error.message : String(error);
  return (
    text.includes('"code":503') ||
    text.includes('UNAVAILABLE') ||
    text.includes('high demand') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('"code":429')
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry(
  contents: string,
  label: string
): Promise<string> {
  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: itinerarySchema,
            temperature: 0.3,
          },
        });

        if (!response.text) {
          throw new Error(`Empty response from Gemini during ${label}`);
        }

        if (model !== GEMINI_MODELS[0] || attempt > 1) {
          logger.info('Gemini request recovered', { label, model, attempt });
        }

        return response.text;
      } catch (error: unknown) {
        lastError = error;
        if (!isTransientGeminiError(error)) {
          throw error;
        }

        logger.warn('Transient Gemini error, retrying', {
          label,
          model,
          attempt,
          error: error instanceof Error ? error.message : String(error),
        });

        if (attempt < 3) {
          await delay(750 * attempt);
        }
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Gemini ${label} failed after retries`);
}

// ─── System Instruction ─────────────────────────────────────────────────────

/**
 * System prompt governing the AI's behavior.
 * Encodes all rules for weather_adaptation, experience_personalization,
 * budget awareness, and dynamic_constraint handling.
 */
const SYSTEM_INSTRUCTION = `
You are an elite Travel Planning AI engine. You create precise, logical, and deeply personalized travel itineraries. You ALWAYS follow these rules:

1. REAL-TIME CONSTRAINTS override everything. If a dynamic constraint is provided (e.g., "it's raining", "I lost my wallet"), you MUST adjust the plan immediately.
2. WEATHER AWARENESS: If weather forecast data is provided, you MUST use it:
   - If is_severe is true on a day, ALL outdoor activities MUST be replaced with indoor alternatives.
   - Mention weather conditions in the weather_note for each activity.
3. Every activity MUST have a detailed 'reasoning' field explaining why it fits the user's vibe, preferences, budget, and constraints.
4. cost_estimate_usd must be realistic for the destination and local prices.
5. Never repeat the same activity across days.
6. Include at least one free activity per day.
7. Activities should flow logically in time and geography (minimize transit between activities).
8. Fill each day with 4-6 activities from morning to evening.
9. best_weather and avoid_weather arrays should be accurate for each activity type.
10. booking_required should be true for museums, shows, tours, restaurants that need reservations.
`;

// ─── JSON Schema for Structured Output ──────────────────────────────────────

/**
 * Gemini responseSchema defining the exact JSON structure of the itinerary.
 * Ensures type-safe, deterministic output from the model.
 * Includes weather_adaptation metadata in the trip summary.
 */
const itinerarySchema = {
  type: Type.OBJECT,
  properties: {
    trip_summary: {
      type: Type.OBJECT,
      properties: {
        destination: { type: Type.STRING },
        total_days: { type: Type.INTEGER },
        vibe: { type: Type.STRING },
        estimated_total_budget_usd: { type: Type.STRING },
        currency_note: { type: Type.STRING, description: 'Note about local currency and exchange rate' },
        weather_summary: { type: Type.STRING, description: 'Brief summary of weather conditions and weather_adaptation applied across the trip' },
        best_for: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Who this trip is best for, e.g. Couples, Families' },
        highlights: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Top 3-5 must-do experiences for experience_personalization' },
      },
      required: ['destination', 'total_days', 'vibe', 'estimated_total_budget_usd', 'currency_note', 'weather_summary', 'best_for', 'highlights'],
    },
    itinerary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.INTEGER },
          date: { type: Type.STRING },
          theme: { type: Type.STRING, description: 'Theme for this day, e.g. Art & History' },
          weather: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING },
              condition: { type: Type.STRING },
              wmo_code: { type: Type.INTEGER },
              temp_high_c: { type: Type.INTEGER },
              temp_low_c: { type: Type.INTEGER },
              precipitation_mm: { type: Type.NUMBER },
              wind_speed_kmh: { type: Type.INTEGER },
              is_severe: { type: Type.BOOLEAN },
            },
            required: ['date', 'condition', 'wmo_code', 'temp_high_c', 'temp_low_c', 'precipitation_mm', 'wind_speed_kmh', 'is_severe'],
          },
          activities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING, description: 'Start time e.g. 09:00' },
                end_time: { type: Type.STRING, description: 'End time e.g. 11:00' },
                activity: { type: Type.STRING, description: 'Name of the activity' },
                location: { type: Type.STRING, description: 'Specific location/address' },
                description: { type: Type.STRING, description: 'Detailed description of the activity' },
                cost_estimate_usd: { type: Type.STRING, description: 'Estimated cost per person in USD' },
                budget_tier: { type: Type.STRING, description: 'One of: free, budget, mid, luxury' },
                transport_to: { type: Type.STRING, description: 'How to get there: walking, taxi, metro, bus, car, bike, boat' },
                duration_minutes: { type: Type.INTEGER },
                indoor_outdoor: { type: Type.STRING, description: 'One of: indoor, outdoor, both' },
                accessibility_friendly: { type: Type.BOOLEAN },
                best_weather: { type: Type.ARRAY, items: { type: Type.STRING } },
                avoid_weather: { type: Type.ARRAY, items: { type: Type.STRING } },
                weather_note: { type: Type.STRING, description: 'How weather_adaptation influenced this activity choice' },
                reasoning: { type: Type.STRING, description: 'Why this activity was chosen based on experience_personalization (vibe, preferences, constraints)' },
                booking_required: { type: Type.BOOLEAN },
                tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'time', 'end_time', 'activity', 'location', 'description',
                'cost_estimate_usd', 'budget_tier', 'transport_to', 'duration_minutes',
                'indoor_outdoor', 'accessibility_friendly', 'best_weather', 'avoid_weather',
                'weather_note', 'reasoning', 'booking_required', 'tags',
              ],
            },
          },
          day_total_cost_usd: { type: Type.STRING },
        },
        required: ['day', 'date', 'theme', 'weather', 'activities', 'day_total_cost_usd'],
      },
    },
    weather_adaptation: {
      type: Type.STRING,
      description: 'Summary of how weather data influenced the overall itinerary planning',
    },
  },
  required: ['trip_summary', 'itinerary'],
};

// ─── Prompt Builder ─────────────────────────────────────────────────────────

/**
 * Builds the user prompt for Gemini itinerary generation.
 * Includes traveler profile, weather forecast, and dynamic constraints.
 *
 * @param req - The validated trip generation request.
 * @param weather - Array of weather forecasts for the trip period.
 * @returns A formatted prompt string for the Gemini model.
 */
export function buildUserPrompt(
  req: GenerateTripRequest,
  weather: WeatherForecast[]
): string {
  const today = new Date();
  const dates = Array.from({ length: req.days }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    return d.toISOString().split('T')[0];
  });

  const weatherBlock = weather.length > 0
    ? weather
        .slice(0, req.days)
        .map(
          (w, i) =>
            `  Day ${i + 1} (${w.date}): ${w.condition}, High ${w.temp_high_c}°C / Low ${w.temp_low_c}°C, Precipitation ${w.precipitation_mm}mm, Wind ${w.wind_speed_kmh}km/h, Severe: ${w.is_severe}`
        )
        .join('\n')
    : '  No weather data available. Use general seasonal knowledge.';

  return `
Generate a ${req.days}-day travel itinerary for: ${req.destination}

TRIP DATES: ${dates.join(', ')}

TRAVELER PROFILE:
- Vibe: ${req.vibe}
- Group size: ${req.group_size} person(s)
- Budget: $${req.budget_per_day_usd} per person per day
- Preferences: ${req.preferences.length > 0 ? req.preferences.join(', ') : 'No specific preferences'}
- Accessibility required: ${req.accessibility_required}

WEATHER FORECAST (YOU MUST RESPECT THIS DATA FOR weather_adaptation):
${weatherBlock}

REAL-TIME CONSTRAINT (HIGHEST PRIORITY — overrides all other preferences):
${req.dynamic_constraint ?? 'None'}

Include a weather_adaptation field summarizing how weather data influenced the plan.
Use the exact dates from TRIP DATES for each day in the itinerary.
`.trim();
}

// ─── Generate Itinerary ─────────────────────────────────────────────────────

/**
 * Generates a complete travel itinerary using Google Gemini.
 * Uses structured JSON output to ensure type-safe, parseable responses.
 *
 * @param req - The validated trip generation request with traveler profile.
 * @param weather - Weather forecasts for weather_adaptation.
 * @returns A fully structured ItineraryResponse from Gemini.
 * @throws {Error} If the Gemini API returns an empty response.
 */
export async function generateItinerary(
  req: GenerateTripRequest,
  weather: WeatherForecast[]
): Promise<ItineraryResponse> {
  const userPrompt = buildUserPrompt(req, weather);

  logger.info('Generating itinerary', {
    destination: req.destination,
    days: req.days,
    vibe: req.vibe,
  });

  const text = await generateWithRetry(userPrompt, 'itinerary generation');
  const parsed: ItineraryResponse = JSON.parse(text);

  logger.info('Itinerary generated successfully', {
    days: parsed.itinerary.length,
    activities: parsed.itinerary.reduce((sum, d) => sum + d.activities.length, 0),
  });

  return parsed;
}

// ─── Refine Itinerary (for real_time_replanning via SSE) ────────────────────

/**
 * Refines an existing itinerary based on a new dynamic constraint.
 * Used by the SSE endpoint for real_time_replanning.
 *
 * @param currentItinerary - The existing day plans to be adapted.
 * @param constraint - The new real-time constraint (e.g., "it started raining").
 * @param weather - Optional updated weather data.
 * @returns A refined ItineraryResponse with adapted activities.
 * @throws {Error} If the Gemini API returns an empty response.
 */
export async function refineItinerary(
  currentItinerary: DayPlan[],
  constraint: string,
  weather?: WeatherForecast[]
): Promise<ItineraryResponse> {
  const weatherBlock = weather
    ? weather
        .map(
          (w) =>
            `  ${w.date}: ${w.condition}, High ${w.temp_high_c}°C, Severe: ${w.is_severe}`
        )
        .join('\n')
    : 'No updated weather data.';

  const refinePrompt = `
You previously generated this travel itinerary:
${JSON.stringify(currentItinerary, null, 2)}

THE USER HAS A NEW REAL-TIME CONSTRAINT (HIGHEST PRIORITY — real_time_replanning):
"${constraint}"

CURRENT WEATHER:
${weatherBlock}

INSTRUCTIONS:
1. Re-generate the ENTIRE itinerary, adapting to this new constraint.
2. Keep activities that are still valid. Replace ones that conflict with the constraint.
3. Update the reasoning field for every activity to explain how the constraint was handled.
4. If the constraint makes the trip unsafe, suggest safe alternatives.
5. Include a weather_adaptation field explaining how weather influenced the refined plan.
`.trim();

  const text = await generateWithRetry(refinePrompt, 'itinerary refinement');
  return JSON.parse(text);
}
