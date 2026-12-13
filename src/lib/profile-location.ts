import { distanceKm, ZONE_POINTS, type Point } from './geo';

/** Nearby reference zones are suggestions, not administrative boundaries. */
export function suggestedProfileZone(point: Point): string {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng) || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) return '';
  let zone = 'Fuera de Madrid';
  let nearest = 30;
  for (const [name, reference] of Object.entries(ZONE_POINTS)) {
    const distance = distanceKm(point, reference);
    if (distance < nearest) { zone = name; nearest = distance; }
  }
  return zone;
}

export function locationErrorMessage(code: number): string {
  if (code === 1) return 'No has permitido usar tu ubicación. Puedes elegir tu zona manualmente o cambiar el permiso en tu navegador.';
  if (code === 3) return 'La ubicación está tardando demasiado. Vuelve a intentarlo o elige tu zona manualmente.';
  return 'No pudimos obtener tu ubicación. Vuelve a intentarlo o elige tu zona manualmente.';
}

/** Extract only neighbourhood/municipality names; never addresses or coordinates. */
export function profileLocality(data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const record = data as Record<string, unknown>;
  const city = typeof record['city'] === 'string' ? record['city'].trim() : '';
  if (city && city.toLocaleLowerCase('es') !== 'madrid') return city.slice(0, 60);
  const info = record['localityInfo'];
  if (info && typeof info === 'object') {
    const areas = (info as Record<string, unknown>)['administrative'];
    if (Array.isArray(areas)) {
      const neighbourhood = areas.find(area => area && typeof area === 'object' && area.adminLevel === 10 && typeof area.name === 'string');
      if (neighbourhood) return String(neighbourhood.name).trim().slice(0, 60);
    }
  }
  const locality = typeof record['locality'] === 'string' ? record['locality'].trim() : '';
  return locality && locality.toLocaleLowerCase('es') !== 'madrid' ? locality.slice(0, 60) : '';
}

export async function detectProfileLocality(point: Point): Promise<string> {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng) || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180) return '';
  const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
  url.searchParams.set('latitude', String(point.lat));
  url.searchParams.set('longitude', String(point.lng));
  url.searchParams.set('localityLanguage', 'es');
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!response.ok) throw new Error('Locality unavailable');
  return profileLocality(await response.json());
}