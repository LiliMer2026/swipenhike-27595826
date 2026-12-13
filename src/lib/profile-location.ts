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