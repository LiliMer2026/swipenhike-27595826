import { describe, expect, it } from 'vitest';
import { storyPresentation } from '@/lib/story-presentation';

describe('Stories de planes', () => {
  const places = ['Retiro', 'Madrid Río', 'La Pedriza', 'Cercedilla'];
  const stories = places.map((location, index) => storyPresentation({ id: String(index), title: location, location, sport: index < 2 ? 'running' : 'trekking' }));
  it('cada plan de ejemplo tiene una imagen diferente', () => {
    expect(new Set(stories.map(story => story.image)).size).toBe(4);
  });
  it('cada plan de ejemplo tiene un recorrido ilustrativo diferente', () => {
    expect(new Set(stories.map(story => story.path)).size).toBe(4);
  });
  it('la presentación de un plan no cambia al reordenar o filtrar la lista', () => {
    const item = { id: 'plan-42', title: 'Camino nuevo', location: 'Sierra', sport: 'trekking' };
    expect(storyPresentation(item)).toEqual(storyPresentation({ ...item }));
  });
});