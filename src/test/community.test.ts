import { describe, expect, it } from 'vitest';
import { compatibility, compatibleProfiles } from '@/lib/community';

const me = { zone: 'Norte', pace: 6, trek_pace: 'moderado' };
describe('Perfiles compatibles', () => {
  it('es compatible con ritmo de running a menos de 1 min/km o el mismo nivel de trekking', () => {
    expect(compatibility(me, { zone: 'Sur', pace: 6.5, trek_pace: 'rapido' }).compatible).toBe(true);
    expect(compatibility(me, { zone: 'Sur', pace: 8, trek_pace: 'moderado' }).compatible).toBe(true);
  });
  it('compartir solo la zona no basta', () => {
    expect(compatibility(me, { zone: 'Norte', pace: 7, trek_pace: 'lento' }).compatible).toBe(false);
    expect(compatibility(me, { zone: 'Sur', pace: 4.5, trek_pace: 'rapido' }).compatible).toBe(false);
  });
  it('ordena primero a quien más comparte y explica por qué', () => {
    const list = compatibleProfiles(me, [
      { name: 'Ana', zone: 'Sur', pace: 6.2, trek_pace: 'rapido' },
      { name: 'Bea', zone: 'Norte', pace: 6, trek_pace: 'moderado' },
      { name: 'Cris', zone: 'Norte', pace: 9, trek_pace: 'lento' },
    ]);
    expect(list.map(item => item.person.name)).toEqual(['Bea', 'Ana']);
    expect(list[0]?.reasons).toEqual(['Ritmo de running parecido', 'Mismo nivel de trekking', 'Misma zona']);
  });
});

it('omite sugerencias eliminadas antes de aplicar el límite sin cambiar el perfil', () => {
  const people = [{ id: 'removed', name: 'Ana', ...me }, { id: 'visible', name: 'Bea', ...me }];
  expect(compatibleProfiles(me, people, 1, ['removed']).map(item => item.person.id)).toEqual(['visible']);
  expect(people).toHaveLength(2);
  expect(compatibleProfiles(me, people, 1).map(item => item.person.id)).toEqual(['removed']);
});
