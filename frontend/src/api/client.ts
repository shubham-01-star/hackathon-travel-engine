import axios from 'axios';
import type { ItineraryData } from '../store/useTripStore';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

interface GenerateRequest {
  destination: string;
  days: number;
  budget: number;
  vibe: string;
  preferences: string[];
}

/**
 * Calls POST /api/trips/generate.
 * Returns the parsed ItineraryData directly (unwrapped from Axios response).
 */
export const generateItinerary = async (data: GenerateRequest): Promise<ItineraryData> => {
  const response = await apiClient.post<ItineraryData>('/trips/generate', data);
  return response.data; // Axios wraps the JSON body in `response.data`
};
