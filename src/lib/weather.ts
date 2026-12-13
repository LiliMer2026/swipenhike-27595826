import type { Point } from './geo';
/** Forecasts only reach about two weeks ahead; further plans show no temperature. */
export const FORECAST_DAYS = 15;
/** Open-Meteo request for the temperature at the plan's start hour, or null when no forecast can exist. */
export function forecastUrl(point: Point | null, startsAt: string, now: number) {
  const start = new Date(startsAt).getTime();
  if (!point || !Number.isFinite(start) || start <= now || start - now > FORECAST_DAYS * 86400000) return null;
  const hour = `${new Date(start).toISOString().slice(0, 13)}:00`;
  return `https://api.open-meteo.com/v1/forecast?latitude=${point.lat.toFixed(3)}&longitude=${point.lng.toFixed(3)}&hourly=temperature_2m&start_hour=${hour}&end_hour=${hour}&timezone=UTC`;
}
/** Whole degrees from the forecast answer, or null when it carries no usable value. */
export function readTemperature(answer: unknown) {
  const value = (answer as { hourly?: { temperature_2m?: unknown[] } } | null)?.hourly?.temperature_2m?.[0];
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null;
}
