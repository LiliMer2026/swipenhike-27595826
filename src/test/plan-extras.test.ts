import { describe, expect, it } from 'vitest';
import { cleanGear, gearSuggestions, goingLabel, meetupSchema, terrainLabel } from '@/lib/meetups';
import { isWikilocAreaMap, wikilocEmbedUrl, wikilocTrailId } from '@/lib/wikiloc';
import { forecastUrl, readTemperature } from '@/lib/weather';

describe('Vista previa de Wikiloc', () => {
  it('distingue el mapa de una zona y no inventa un recorrido', () => {
    const link = 'https://es.wikiloc.com/wikiloc/map.do?sw=40.74646536653542%2C-3.875031864565139&ne=40.751891585400955%2C-3.8678691514776395&place=Collado%20de%20la%20Pedriza&page=1';
    expect(isWikilocAreaMap(link)).toBe(true);
    expect(wikilocEmbedUrl(link)).toBeNull();
    expect(isWikilocAreaMap('https://wikiloc.com.evil.com/wikiloc/map.do')).toBe(false);
    expect(isWikilocAreaMap('https://es.wikiloc.com/rutas-senderismo/ruta-16926316')).toBe(false);
  });
  it('reconoce enlaces de rutas de Wikiloc y saca su mapa', () => {
    expect(wikilocTrailId('https://es.wikiloc.com/rutas-senderismo/siete-picos-desde-cercedilla-16926316')).toBe('16926316');
    expect(wikilocEmbedUrl('https://www.wikiloc.com/hiking-trails/la-pedriza-9876543')).toBe('https://www.wikiloc.com/wikiloc/embedv2.do?id=9876543&elevation=off&images=off&maptype=H');
  });
  it('no muestra mapa con otros enlaces', () => {
    for (const link of ['', 'https://komoot.com/tour/123456', 'http://es.wikiloc.com/rutas/x-123456', 'https://wikiloc.com.evil.com/x-123456', 'https://es.wikiloc.com/rutas-senderismo']) expect(wikilocEmbedUrl(link)).toBeNull();
  });
});
describe('Gente apuntada y temperatura', () => {
  it('cuenta a quien organiza y a las personas aceptadas', () => {
    expect(goingLabel({ going: 0, organizer_id: null })).toBe('Sé la primera persona en apuntarte');
    expect(goingLabel({ going: 0, organizer_id: 'org' })).toBe('1 persona apuntada');
    expect(goingLabel({ going: 3, organizer_id: 'org' })).toBe('4 personas apuntadas');
  });
  it('solo pide previsión para quedadas de las próximas dos semanas con punto conocido', () => {
    const now = new Date('2026-12-13T12:00:00Z').getTime(); const point = { lat: 40.7376, lng: -4.067 };
    expect(forecastUrl(point, '2026-12-19T08:30:00Z', now)).toContain('start_hour=2026-12-19T08:00&end_hour=2026-12-19T08:00');
    expect(forecastUrl(point, '2027-01-20T08:00:00Z', now)).toBeNull();
    expect(forecastUrl(point, '2026-12-01T08:00:00Z', now)).toBeNull();
    expect(forecastUrl(null, '2026-12-19T08:30:00Z', now)).toBeNull();
  });
  it('redondea la temperatura y descarta respuestas vacías', () => {
    expect(readTemperature({ hourly: { temperature_2m: [8.6] } })).toBe(9);
    expect(readTemperature({ hourly: { temperature_2m: [null] } })).toBeNull();
    expect(readTemperature({})).toBeNull();
  });
});
describe('Material, terreno y niños', () => {
  const plan = { title: 'Ruta de prueba', sport: 'trekking', starts_at: '2099-01-01T10:00', location: 'Estación de Cercedilla', distance: 10, elevation: 300, pace: 6, duration_min: 240, zone: 'Sierra de Guadarrama', spots: 4, car_spots: 0, women_only: false, description: '', safety: 'Agua, abrigo y vuelta a las 14:00', route_url: '', whatsapp_url: 'https://chat.whatsapp.com/abc123' };
  it('terreno, niños y material son opcionales', () => {
    const parsed = meetupSchema.parse(plan);
    expect(parsed.terrain).toBe(''); expect(parsed.no_children).toBe(false); expect(parsed.gear).toEqual([]);
    expect(meetupSchema.safeParse({ ...plan, terrain: 'sendero', no_children: true, gear: ['Bastones'] }).success).toBe(true);
    expect(terrainLabel('sendero')).toBe('Sendero'); expect(terrainLabel(null)).toBe('');
  });
  it('solo admite material de la lista y del deporte de la quedada', () => {
    expect(meetupSchema.safeParse({ ...plan, gear: ['Una cosa inventada'] }).success).toBe(false);
    expect(meetupSchema.safeParse({ ...plan, terrain: 'luna' }).success).toBe(false);
    expect(cleanGear('running', ['Bastones', 'Agua', 'Agua'])).toEqual(['Agua']);
    expect(gearSuggestions('trekking')).toContain('Calzado de montaña');
  });
});
