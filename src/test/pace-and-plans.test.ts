import { describe, expect, it } from 'vitest';
import { paceLabel, paceWarning, transportLabel, transportOptions } from '@/lib/meetups';
import { meetupImage, meetupImages, templateImages } from '@/lib/meetup-images';
import { averageStars, hasProfileChanges } from '@/lib/profile-actions';
import { madridDay, monthCells, upcomingPlans } from '@/lib/plan-calendar';
import { storyPresentation } from '@/lib/story-presentation';

describe('Aviso de ritmo', () => {
  const me = { pace: 6, trek_pace: 'lento' };
  it('avisa si el running va muy por encima o muy por debajo de mi ritmo', () => {
    expect(paceWarning({ sport: 'running', pace: 4.8, trek_pace: null }, me)).toBe('faster');
    expect(paceWarning({ sport: 'running', pace: 7.5, trek_pace: null }, me)).toBe('slower');
    expect(paceWarning({ sport: 'running', pace: 6.5, trek_pace: null }, me)).toBeNull();
  });
  it('avisa en trekking solo entre lento y rápido', () => {
    expect(paceWarning({ sport: 'trekking', pace: 6, trek_pace: 'rapido' }, me)).toBe('faster');
    expect(paceWarning({ sport: 'trekking', pace: 6, trek_pace: 'lento' }, { ...me, trek_pace: 'rapido' })).toBe('slower');
    expect(paceWarning({ sport: 'trekking', pace: 6, trek_pace: 'moderado' }, me)).toBeNull();
    expect(paceWarning({ sport: 'trekking', pace: 6, trek_pace: null }, me)).toBeNull();
  });
  it('formatea el ritmo en minutos:segundos (ej. 6:30)', () => {
    expect(paceLabel(6.5)).toBe('6:30');
    expect(paceLabel(6)).toBe('6:00');
    expect(paceLabel(5.1)).toBe('5:06');
    expect(paceLabel(5.999)).toBe('6:00');
    expect(paceLabel(null)).toBe('');
  });
});
describe('Imágenes sin repetir', () => {
  it('cada imagen del catálogo es distinta', () => {
    expect(new Set(meetupImages.map(image => image.url)).size).toBe(meetupImages.length);
  });
  it('al publicar se ofrecen cuatro plantillas por tipo de actividad, sin mezclar deportes', () => {
    const trekking = templateImages('trekking').map(image => image.key);
    const running = templateImages('running').map(image => image.key);
    expect(trekking).toHaveLength(4);
    expect(running).toHaveLength(4);
    expect(trekking.filter(key => running.includes(key))).toEqual([]);
  });
  it('la foto subida por quien organiza sustituye a la plantilla', () => {
    expect(meetupImage({ id: 'plan-1', sport: 'running', image_key: 'steps', image_path: 'u/f.jpg' }).url).toBe('/api/public/meetup-image/plan-1');
    expect(storyPresentation({ id: 'plan-1', title: 'Plan', location: 'Sierra', sport: 'running', image_key: 'steps', image_path: 'u/f.jpg' }).image).toBe('/api/public/meetup-image/plan-1');
  });
  it('doce planes distintos tienen doce recorridos ilustrativos distintos', () => {
    const paths = Array.from({ length: 12 }, (_, index) => storyPresentation({ id: `plan-${index}`, title: 'Plan', location: 'Sierra', sport: index % 2 ? 'running' : 'trekking' }).path);
    expect(new Set(paths).size).toBe(12);
  });
});
describe('Perfil y calendario', () => {
  it('la valoración del perfil es la media de sus estrellas', () => {
    expect(averageStars([])).toBeNull();
    expect(averageStars([{ stars: 5 }, { stars: 4 }, { stars: 4 }])).toBe(4.3);
  });
  it('guardar solo procede cuando hay cambios', () => {
    expect(hasProfileChanges({ name: 'Lili', zone: '' }, { name: 'Lili' })).toBe(false);
    expect(hasProfileChanges({ name: 'Lili', zone: '' }, { name: 'Lili', zone: 'Centro' })).toBe(true);
    expect(hasProfileChanges({ name: 'Lili', adult: 'on' }, { name: 'Lili' })).toBe(true);
  });
  it('el calendario empieza en lunes y sitúa cada plan en su día de Madrid', () => {
    const cells = monthCells(2026, 12);
    expect(cells.indexOf('2026-12-01')).toBe(1);
    expect(cells.filter(Boolean)).toHaveLength(31);
    expect(madridDay('2026-12-15T23:30:00Z')).toBe('2026-12-16');
  });
  it('solo cuentan los planes futuros no cancelados', () => {
    const now = new Date('2026-12-13T12:00:00Z').getTime();
    const plans = [{ starts_at: '2026-12-20T08:00:00Z', status: 'activa' }, { starts_at: '2026-12-10T08:00:00Z', status: 'activa' }, { starts_at: '2026-12-22T08:00:00Z', status: 'cancelada' }];
    expect(upcomingPlans(plans, now)).toHaveLength(1);
  });
});
describe('Transporte al apuntarse', () => {
  it('siempre se puede indicar que vas en tu coche', () => {
    expect(transportOptions(0).map(option => option.value)).toContain('coche_propio');
    expect(transportLabel('coche_ofrezco')).toBe('Voy en mi coche y ofrezco plazas');
  });
  it('pedir plaza de coche solo aparece si quien organiza tiene plazas', () => {
    expect(transportOptions(0).map(option => option.value)).not.toContain('coche');
    expect(transportOptions(2).map(option => option.value)).toContain('coche');
  });
});

import { planStage } from '@/lib/plan-calendar';
describe('Grupos de Mis planes', () => {
  const now = new Date('2026-12-13T12:00:00Z').getTime();
  it('separa próximas, terminadas y canceladas', () => {
    expect(planStage({ status: 'activa', starts_at: '2027-01-09T09:00:00Z' }, now)).toBe('proxima');
    expect(planStage({ status: 'cerrada', starts_at: '2027-01-09T09:00:00Z' }, now)).toBe('proxima');
    expect(planStage({ status: 'realizada', starts_at: '2026-12-06T15:30:00Z' }, now)).toBe('terminada');
    expect(planStage({ status: 'activa', starts_at: '2026-12-01T09:00:00Z' }, now)).toBe('terminada');
    expect(planStage({ status: 'cancelada', starts_at: '2027-01-09T09:00:00Z' }, now)).toBe('cancelada');
  });
});
