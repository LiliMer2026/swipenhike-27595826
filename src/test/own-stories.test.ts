import { describe, expect, it } from 'vitest';
import { canRemoveRequest, ownStories } from '@/lib/meetups';

describe('album stories', () => {
  const plans = [
    { id: 'a', organizer_id: 'me', status: 'activa' },
    { id: 'b', organizer_id: 'other', status: 'activa' },
    { id: 'c', organizer_id: 'other', status: 'realizada' },
    { id: 'd', organizer_id: 'other', status: 'activa' },
    { id: 'e', organizer_id: 'me', status: 'cancelada' },
  ];
  const requests = [{ meetup_id: 'c', status: 'aceptada' }, { meetup_id: 'd', status: 'pendiente' }];
  it('only shows plans you organize or were accepted into', () => {
    expect(ownStories(plans, requests, 'me').map(plan => plan.id)).toEqual(['a', 'c']);
  });
});

describe('eliminar solicitudes', () => {
  it('de las próximas solo se pueden eliminar las rechazadas', () => {
    expect(canRemoveRequest('rechazada')).toBe(true);
    expect(canRemoveRequest('pendiente')).toBe(false);
    expect(canRemoveRequest('aceptada')).toBe(false);
  });
});

it('las solicitudes de quedadas terminadas o canceladas se pueden quitar de la lista, sea cual sea su estado', () => {
  for (const status of ['aceptada', 'pendiente', 'rechazada']) {
    expect(canRemoveRequest(status, 'terminada')).toBe(true);
    expect(canRemoveRequest(status, 'cancelada')).toBe(true);
  }
});
