import ridge from '@/assets/sendero-cresta.asset.json';
import hiking from '@/assets/caminata-montana.asset.json';
import running from '@/assets/running-grupo.asset.json';
import park from '@/assets/parque-estanque.asset.json';
import peaks from '@/assets/paisaje-cumbres.asset.json';

export const MEETUP_IMAGE_KEYS = ['ridge', 'hiking', 'runners', 'park', 'peaks'] as const;
export const meetupImages = [
  { key: 'ridge', url: ridge.url, label: 'Sendero entre cumbres' },
  { key: 'hiking', url: hiking.url, label: 'Senderistas en la montaña' },
  { key: 'runners', url: running.url, label: 'Running en compañía' },
  { key: 'park', url: park.url, label: 'Estanque del parque' },
  { key: 'peaks', url: peaks.url, label: 'Paisaje de montaña' },
] as const;

export function selectedMeetupImage(key: string | undefined) {
  return meetupImages.find(image => image.key === key);
}

export function meetupImage(item: { image_key?: string; sport: string }) {
  return selectedMeetupImage(item.image_key) ?? meetupImages[item.sport === 'running' ? 2 : 1];
}