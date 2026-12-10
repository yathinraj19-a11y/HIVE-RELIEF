import { REGION_CONFIG } from '@/config/region';
import { openMeteoResponseSchema } from '@/lib/parsers';
import type { WeatherState } from '@/types/swarm';

function describeWmoCode(code: number): string {
  if (code >= 95) return 'Severe Thunderstorm';
  if (code >= 80) return 'Heavy Rain Showers';
  if (code >= 61) return 'Moderate to Heavy Rain';
  if (code >= 51) return 'Light Drizzle & Overcast';
  if (code >= 45) return 'Low Visibility Fog';
  if (code >= 1) return 'Partly Cloudy';
  return 'Clear Sky';
}

/**
 * Fetches live atmospheric conditions from Open-Meteo (free, no API key).
 * Gracefully falls back when offline or unreachable.
 */
export async function fetchOpenMeteoWeather(): Promise<WeatherState | null> {
  try {
    const { latitude, longitude } = REGION_CONFIG.openMeteoParams;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) return null;
    const parsed = openMeteoResponseSchema.safeParse(await res.json());
    if (!parsed.success || !parsed.data.current) return null;
    const c = parsed.data.current;

    return {
      temperatureC: c.temperature_2m ?? 26,
      humidityPct: c.relative_humidity_2m ?? 72,
      precipitationMm: c.precipitation ?? 0,
      windSpeedKmh: c.wind_speed_10m ?? 12,
      condition: describeWmoCode(c.weather_code ?? 0),
      source: 'open-meteo',
      fetchedAt: new Date().toLocaleTimeString(),
    };
  } catch {
    return null;
  }
}

