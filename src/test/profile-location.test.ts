import { describe, expect, it } from 'vitest';
import { suggestedProfileZone, locationErrorMessage } from '@/lib/profile-location';
import { ZONE_POINTS } from '@/lib/geo';

describe('Ubicación aproximada del perfil', () => {
  it('sugiere únicamente una zona, no coordenadas, cerca de cada referencia', () => {
    for (const [zone, point] of Object.entries(ZONE_POINTS)) expect(suggestedProfileZone(point)).toBe(zone);
    expect(suggestedProfileZone({ lat: 40.417, lng: -3.704 })).toBe('Centro');
  });
  it('no asigna una zona madrileña a una posición lejana', () => {
    expect(suggestedProfileZone({ lat: 41.3851, lng: 2.1734 })).toBe('Fuera de Madrid');
  });
  it('rechaza posiciones inválidas sin cambiar la zona', () => {
    expect(suggestedProfileZone({ lat: NaN, lng: -3.7 })).toBe('');
    expect(suggestedProfileZone({ lat: 91, lng: -3.7 })).toBe('');
  });
  it('permite seguir con la elección manual si se deniega el permiso o falla la ubicación', () => {
    expect(locationErrorMessage(1)).toContain('No has permitido');
    expect(locationErrorMessage(1)).toContain('manualmente');
    expect(locationErrorMessage(2)).toContain('manualmente');
    expect(locationErrorMessage(3)).toContain('tardando demasiado');
  });
});