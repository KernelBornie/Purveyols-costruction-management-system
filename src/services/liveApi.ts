import api from '../api/axios';

export interface WeatherData {
  city: string;
  temp: number;
  condition: string;
  humidity: number;
  wind: number;
  rain: number;
  timestamp: string;
}

export const liveApi = {
  // Fetch live weather telemetry for a specific city
  getLiveWeather: async (city: string): Promise<any> => {
    const res = await api.get(`/api/weather/live?city=${encodeURIComponent(city)}`);
    return res.data;
  },

  // Fetch AI/Cognitive report insights
  getAiInsights: async (): Promise<{ report: string }> => {
    const res = await fetch('/api/ai/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!res.ok) {
      throw new Error('AI report engine returned an error status.');
    }
    return res.json();
  },

  // Fetch full live state update (telemetry, projects, logbooks)
  getLiveState: async (): Promise<any> => {
    const res = await api.get('/api/state');
    return res.data;
  }
};
