import { describe, expect, it } from 'vitest';
import { blockingRequestIds, recoverPassed, resolveDiscoveryView, withoutRequested } from '@/lib/discovery-state';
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
  it('en escritorio siempre muestra listado y en móvil o tablet respeta swipe y listado', () => {
    expect(resolveDiscoveryView('swipe', true)).toBe('listado');
    expect(resolveDiscoveryView(undefined, true)).toBe('listado');
    expect(resolveDiscoveryView('swipe', false)).toBe('swipe');
    expect(resolveDiscoveryView('listado', false)).toBe('listado');
  });
});

describe('Planes ya solicitados', () => {
  it.each(['pendiente', 'aceptada', 'espera', 'rechazada'])('oculta solicitudes %s al cargar los planes', status => {
    const requests = [{ meetup_id: 'solicitado', status }];
    expect(withoutRequested([{ id: 'solicitado' }, { id: 'nuevo' }], blockingRequestIds(requests))).toEqual([{ id: 'nuevo' }]);
  });
  it('vuelve a mostrar un plan cuya solicitud se retiró', () => {
    const requests = [{ meetup_id: 'retirado', status: 'cancelada' }];
    expect(withoutRequested([{ id: 'retirado' }, { id: 'nuevo' }], blockingRequestIds(requests))).toEqual([{ id: 'retirado' }, { id: 'nuevo' }]);
  });
  it('recuperar descartes no recupera planes solicitados', () => {
    const plans = withoutRequested([{ id: 'solicitado' }, { id: 'descartado' }], ['solicitado']);
    expect(withoutRequested(plans, recoverPassed(['descartado']))).toEqual([{ id: 'descartado' }]);
  });
});