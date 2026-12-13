import { describe, expect, it } from 'vitest';
import { filterMeetups, matchesPlace, paceLevel, placeSuggestions, trekPaceLabel, PACE_LEVELS, type Meetup } from '@/lib/meetups';
import { weekendDays } from '@/lib/plan-calendar';

const base = { status: 'activa', hidden: false, women_only: false, distance: 8, elevation: 100, duration_min: 90, lat: null, lng: null };
const plans = [
  { ...base, id: 'hoy-run', sport: 'running', pace: 7, trek_pace: null, starts_at: '2026-12-16T18:00:00Z', location: 'Puerta del Retiro', zone: 'Centro' },
  { ...base, id: 'sabado', sport: 'trekking', pace: 6, trek_pace: 'moderado', starts_at: '2026-12-19T08:00:00Z', location: 'Estación de Cercedilla', zone: 'Sierra de Guadarrama' },
  { ...base, id: 'domingo', sport: 'trekking', pace: 6, trek_pace: 'rapido', starts_at: '2026-12-20T08:00:00Z', location: 'Puerto de Cotos', zone: 'Sierra de Guadarrama' },
  { ...base, id: 'otro-finde', sport: 'running', pace: 5, trek_pace: null, starts_at: '2026-12-26T09:00:00Z', location: 'Casa de Campo', zone: 'Oeste' },
] as unknown as Meetup[];
const wednesday = new Date('2026-12-16T10:00:00Z').getTime();
const filters = { sport: 'todos' as const, women: false, day: 'todos', pace: 'todos' };
const ids = (extra: object) => filterMeetups(plans, { ...filters, ...extra }, null, wednesday).map(plan => plan.id);

describe('Filtro de día', () => {
  it('«Hoy» deja solo las quedadas de hoy', () => expect(ids({ day: 'hoy' })).toEqual(['hoy-run']));
  it('«Este finde» deja sábado y domingo de esta semana', () => {
    expect(weekendDays(wednesday)).toEqual(['2026-12-19', '2026-12-20']);
    expect(ids({ day: 'finde' })).toEqual(['sabado', 'domingo']);
    expect(weekendDays(new Date('2026-12-19T10:00:00Z'))).toEqual(['2026-12-19', '2026-12-20']);
    expect(weekendDays(new Date('2026-12-20T10:00:00Z'))).toEqual(['2026-12-20']);
  });
  it('un día del calendario deja solo ese día en hora de Madrid', () => {
    expect(ids({ day: '2026-12-26' })).toEqual(['otro-finde']);
    const late = [{ ...plans[0], id: 'noche', starts_at: '2026-12-18T23:30:00Z' }] as unknown as Meetup[];
    expect(filterMeetups(late, { ...filters, day: '2026-12-19' }, null, wednesday)).toHaveLength(1);
  });
});
describe('Zona de salida con autocompletado', () => {
  it('encuentra por zona o punto de salida, sin importar tildes ni mayúsculas', () => {
    expect(ids({ location: 'sierra' })).toEqual(['sabado', 'domingo']);
    expect(ids({ location: 'estacion' })).toEqual(['sabado']);
    expect(matchesPlace({ location: 'Casa de Campo', zone: 'Oeste' }, '')).toBe(true);
  });
  it('sugiere zonas y puntos que contienen lo escrito', () => {
    expect(placeSuggestions(plans, 'ce')).toEqual(['Centro', 'Estación de Cercedilla']);
    expect(placeSuggestions(plans, '')[0]).toBe('Centro');
  });
});
describe('Niveles de ritmo', () => {
  it('se llaman Iniciación, Intermedio y Avanzado', () => {
    expect(PACE_LEVELS.map(level => level.label)).toEqual(['Iniciación', 'Intermedio', 'Avanzado']);
    expect(['lento', 'moderado', 'rapido'].map(trekPaceLabel)).toEqual(['Iniciación', 'Intermedio', 'Avanzado']);
  });
  it('clasifica trekking y running en el mismo nivel', () => {
    expect(paceLevel({ sport: 'trekking', pace: 6, trek_pace: 'lento' })).toBe('iniciacion');
    expect(paceLevel({ sport: 'running', pace: 7, trek_pace: null })).toBe('iniciacion');
    expect(paceLevel({ sport: 'running', pace: 6, trek_pace: null })).toBe('intermedio');
    expect(paceLevel({ sport: 'running', pace: 5, trek_pace: null })).toBe('avanzado');
    expect(ids({ pace: 'avanzado' })).toEqual(['domingo', 'otro-finde']);
    expect(ids({ pace: 'intermedio' })).toEqual(['sabado']);
  });
});
