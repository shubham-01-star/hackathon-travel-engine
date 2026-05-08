import { create } from 'zustand';

// Matches the backend ItineraryResponse + metadata returned by /api/trips/generate
export interface ItineraryData {
  trip_id?: string;
  trip_summary: {
    destination: string;
    total_days: number;
    vibe: string;
    estimated_total_budget_usd: string;
    currency_note: string;
    weather_summary: string;
    best_for: string[];
    highlights: string[];
  };
  itinerary: Array<{
    day: number;
    date: string;
    theme: string;
    weather: {
      date: string;
      condition: string;
      wmo_code: number;
      temp_high_c: number;
      temp_low_c: number;
      precipitation_mm: number;
      wind_speed_kmh: number;
      is_severe: boolean;
    };
    activities: Array<{
      time: string;
      end_time: string;
      activity: string;
      location: string;
      description: string;
      cost_estimate_usd: string;
      budget_tier: string;
      transport_to: string;
      duration_minutes: number;
      indoor_outdoor: string;
      accessibility_friendly: boolean;
      best_weather: string[];
      avoid_weather: string[];
      weather_note: string;
      reasoning: string;
      booking_required: boolean;
      tags: string[];
    }>;
    day_total_cost_usd: string;
  }>;
  weather?: Array<{
    date: string;
    condition: string;
    wmo_code: number;
    temp_high_c: number;
    temp_low_c: number;
    precipitation_mm: number;
    wind_speed_kmh: number;
    is_severe: boolean;
  }>;
}

interface TripState {
  destination: string;
  days: number;
  budget: number;
  vibe: string;
  preferences: string[];
  itinerary: ItineraryData | null;
  isLoading: boolean;
  setDestination: (dest: string) => void;
  setDays: (days: number) => void;
  setBudget: (budget: number) => void;
  setVibe: (vibe: string) => void;
  togglePreference: (pref: string) => void;
  setItinerary: (itinerary: ItineraryData) => void;
  setIsLoading: (loading: boolean) => void;
}

export const useTripStore = create<TripState>((set) => ({
  destination: '',
  days: 7,
  budget: 25,
  vibe: 'Future',
  preferences: [],
  itinerary: null,
  isLoading: false,
  setDestination: (destination) => set({ destination }),
  setDays: (days) => set({ days }),
  setBudget: (budget) => set({ budget }),
  setVibe: (vibe) => set({ vibe }),
  togglePreference: (pref) => set((state) => ({
    preferences: state.preferences.includes(pref) 
      ? state.preferences.filter(p => p !== pref)
      : [...state.preferences, pref]
  })),
  setItinerary: (itinerary) => set({ itinerary }),
  setIsLoading: (isLoading) => set({ isLoading }),
}));
