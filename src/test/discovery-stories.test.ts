import { describe, expect, it } from 'vitest';
import { discoveryStories } from '@/lib/discovery-stories';

describe('Selección de stories en Descubrir', () => {
  it('limita a cinco los stories de muestra aunque haya más planes', () => {
    const plans = Array.from({ length: 20 }, (_, index) => ({ id: String(index), demo: true }));
    expect(discoveryStories([], plans)).toEqual(plans.slice(0, 5));
  });
  it('no crea stories automáticamente para quedadas reales', () => {
    expect(discoveryStories([], [{ id: 'real', demo: false }])).toEqual([]);
  });
  it('conserva todos los publicados y no duplica su plan como muestra', () => {
    const published = Array.from({ length: 7 }, (_, index) => ({ id: String(index), demo: true, story_id: `story-${index}` }));
    expect(discoveryStories(published, [{ id: '0', demo: true }, { id: 'muestra', demo: true }])).toEqual([...published, { id: 'muestra', demo: true }]);
  });
});