import { describe, expect, it } from 'vitest';
import { recoverPassed } from '@/lib/discovery-state';
import { filtersSchema } from '@/lib/meetups';

describe('Recuperar planes descartados', () => {
  it('recupera solo el último descarte sin modificar la lista original', () => {
    const passed = ['primero', 'segundo'];
    expect(recoverPassed(passed)).toEqual(['primero']);
    expect(passed).toEqual(['primero', 'segundo']);
  });
  it('recupera todos los descartes sin cambiar las solicitudes enviadas', () => {
    const requested = ['solicitado'];
    const excluded = [...recoverPassed(['descartado'], true), ...requested];
    expect(excluded).toEqual(['solicitado']);
  });
  it('permite recuperar una lista vacía', () => expect(recoverPassed([])).toEqual([]));
  it('conserva la vista listado y los filtros al leer el enlace', () => {
    expect(filtersSchema.parse({ view: 'listado', sport: 'trekking', women: true })).toMatchObject({ view: 'listado', sport: 'trekking', women: true });
    expect(filtersSchema.parse({}).view).toBe('swipe');
  });
});