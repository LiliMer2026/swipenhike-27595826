import { describe, expect, it } from 'vitest';
import { canLeaveRequest, canRemoveRequest, durationLabel, filterMeetups, isFull, shareText, type Meetup } from '@/lib/meetups';
import { distanceKm, meetupPoint } from '@/lib/geo';

const base = { sport: 'trekking', status: 'activa', hidden: false, women_only: false, starts_at: '2099-01-01T10:00:00Z', pace: 6, location: 'Estación de Cercedilla' };
const plans = [
  { ...base, id: 'sierra', distance: 12, elevation: 600, duration_min: 300, zone: 'Sierra de Guadarrama', lat: 40.7376, lng: -4.067 },
  { ...base, id: 'retiro', sport: 'running', distance: 6, elevation: 0, duration_min: 45, zone: 'Centro', lat: 40.4199, lng: -3.6887 },
  { ...base, id: 'sin-datos', distance: 9, elevation: 250, duration_min: null, zone: null, lat: null, lng: null },
] as unknown as Meetup[];
const filters = { sport: 'todos' as const, women: false, day: 'todos', pace: 'todos' };
const ids = (extra: object, position?: { lat: number; lng: number }) => filterMeetups(plans, { ...filters, ...extra }, position).map(plan => plan.id).sort();
const sol = { lat: 40.4168, lng: -3.7038 };

describe('Filtros de descubrimiento', () => {
  it('filtra por zona de salida', () => { expect(ids({ zone: 'Centro' })).toEqual(['retiro']); expect(ids({ zone: 'todos' })).toHaveLength(3); });
  it('filtra por kilómetros, desnivel y duración', () => {
    expect(ids({ km: 'corta' })).toEqual(['retiro']);
    expect(ids({ km: 'media' })).toEqual(['sierra', 'sin-datos']);
    expect(ids({ climb: 'llano' })).toEqual(['retiro']);
    expect(ids({ climb: 'fuerte' })).toEqual(['sierra']);
    expect(ids({ time: 'larga' })).toEqual(['sierra']);
    expect(ids({ time: 'corta' })).toEqual(['retiro']);
  });
  it('filtra por distancia de ti solo cuando conoce tu ubicación y deja fuera planes sin punto conocido', () => {
    expect(ids({ near: '10' })).toHaveLength(3);
    expect(ids({ near: '10' }, sol)).toEqual(['retiro']);
    expect(ids({ near: '60' }, sol)).toEqual(['retiro', 'sierra']);
  });
  it('usa la zona como punto aproximado si el plan no tiene posición', () => {
    expect(meetupPoint({ lat: null, lng: null, zone: 'Centro' })).toEqual({ lat: 40.4168, lng: -3.7038 });
    expect(meetupPoint({ lat: null, lng: null, zone: 'Fuera de Madrid' })).toBeNull();
    expect(Math.round(distanceKm(sol, { lat: 40.7376, lng: -4.067 }))).toBe(47);
  });
});
describe('Duración y enlace compartible', () => {
  it('muestra la duración en horas y minutos', () => { expect(durationLabel(210)).toBe('3 h 30 min'); expect(durationLabel(45)).toBe('45 min'); expect(durationLabel(120)).toBe('2 h'); expect(durationLabel(null)).toBe(''); });
  it('el mensaje para WhatsApp lleva el plan y su enlace', () => {
    const text = shareText({ title: 'Entre pinos', starts_at: '2026-12-20T08:30:00Z', location: 'Estación de Cercedilla', distance: 10, duration_min: 240, sport: 'trekking' }, 'https://ejemplo.app/quedada/1');
    expect(text).toContain('Trekking: Entre pinos'); expect(text).toContain('10 km · 4 h'); expect(text.endsWith('https://ejemplo.app/quedada/1')).toBe(true);
  });
});
describe('Lista de espera', () => {
  it('un grupo con 0 plazas está completo', () => { expect(isFull({ spots: 0 })).toBe(true); expect(isFull({ spots: 1 })).toBe(false); });
  it('se puede retirar una solicitud solo antes de la quedada', () => {
    for (const status of ['pendiente', 'aceptada', 'espera']) expect(canLeaveRequest(status, 'proxima')).toBe(true);
    expect(canLeaveRequest('espera', 'terminada')).toBe(false);
    expect(canLeaveRequest('rechazada', 'proxima')).toBe(false);
  });
  it('una solicitud retirada se puede quitar de la lista; una en espera no', () => { expect(canRemoveRequest('cancelada')).toBe(true); expect(canRemoveRequest('espera')).toBe(false); });
});
