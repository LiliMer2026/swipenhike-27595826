import { describe, expect, it } from 'vitest';
import { meetupImage, meetupImages } from '@/lib/meetup-images';
import { storyPresentation } from '@/lib/story-presentation';
import { meetupSchema, filterMeetups, type Meetup } from '@/lib/meetups';
describe('Imagen elegida del plan', () => {
  it('la elección prevalece sobre el deporte', () => {
    const image = meetupImages[3];
    expect(meetupImage({ sport: 'running', image_key: image.key }).url).toBe(image.url);
    expect(meetupImage({ sport: 'trekking', image_key: image.key }).url).toBe(image.url);
  });
  it('el story respeta la misma foto que la tarjeta y Mis planes', () => {
    const item = { id: 'plan', title: 'Retiro', location: 'Retiro', sport: 'running', image_key: 'peaks' };
    expect(storyPresentation(item).image).toBe(meetupImage(item).url);
  });
  it('la publicación conserva una elección válida y rechaza una imagen desconocida', () => {
    const input = { title: 'Plan de prueba', sport: 'running', starts_at: '2099-01-01T10:00', location: 'Retiro', distance: 6, elevation: 0, pace: 6, duration_min: 60, zone: 'Centro', spots: 5, car_spots: 0, women_only: false, description: '', safety: '', route_url: '', whatsapp_url: 'https://chat.whatsapp.com/Test123', image_key: 'park' };
    expect(meetupSchema.parse(input).image_key).toBe('park');
    expect(meetupSchema.safeParse({ ...input, image_key: 'https://example.com/other.jpg' }).success).toBe(false);
  });
});
describe('Ubicación de planes', () => {
  const plans = [ { id: 'a', location: 'Retiro', sport: 'running', status: 'activa', hidden: false, women_only: false, starts_at: '2099-01-01T10:00', pace: 6 }, { id: 'b', location: 'Cercedilla', sport: 'trekking', status: 'activa', hidden: false, women_only: false, starts_at: '2099-01-02T10:00', pace: 6 } ] as Meetup[];
  const filters = { sport: 'todos' as const, women: false, day: 'todos', pace: 'todos' };
  it('muestra únicamente los planes del punto de encuentro elegido', () => {
    expect(filterMeetups(plans, { ...filters, location: 'Retiro' }).map(plan => plan.id)).toEqual(['a']);
    expect(filterMeetups(plans, filters)).toHaveLength(2);
  });
});