import ridge from '@/assets/sendero-cresta.asset.json';
import hiking from '@/assets/caminata-montana.asset.json';
import running from '@/assets/running-grupo.asset.json';
import park from '@/assets/parque-estanque.asset.json';
import peaks from '@/assets/paisaje-cumbres.asset.json';
import lake from '@/assets/lago-montana.asset.json';
import lagoon from '@/assets/laguna-roca.asset.json';
import avenue from '@/assets/carrera-parque.asset.json';
import steps from '@/assets/pasos-asfalto.asset.json';
import street from '@/assets/carrera-calle.asset.json';
import meadow from '@/assets/sendero-pradera.asset.json';
import hillside from '@/assets/grupo-ladera.asset.json';

export const MEETUP_IMAGE_KEYS = ['ridge', 'hiking', 'runners', 'park', 'peaks', 'lake', 'lagoon', 'avenue', 'steps', 'street', 'meadow', 'hillside'] as const;
export type MeetupImageKey = typeof MEETUP_IMAGE_KEYS[number];
export const meetupImages = [
  { key: 'ridge', url: ridge.url, label: 'Sendero entre cumbres' },
  { key: 'hiking', url: hiking.url, label: 'Senderistas en la montaña' },
  { key: 'runners', url: running.url, label: 'Running en compañía' },
  { key: 'park', url: park.url, label: 'Estanque del parque' },
  { key: 'peaks', url: peaks.url, label: 'Paisaje de montaña' },
  { key: 'lake', url: lake.url, label: 'Laguna entre montañas' },
  { key: 'lagoon', url: lagoon.url, label: 'Lago y paredes de roca' },
  { key: 'avenue', url: avenue.url, label: 'Corredor en el parque' },
  { key: 'steps', url: steps.url, label: 'Pasos sobre el asfalto' },
  { key: 'street', url: street.url, label: 'Corredores en la ciudad' },
  { key: 'meadow', url: meadow.url, label: 'Sendero por la pradera' },
  { key: 'hillside', url: hillside.url, label: 'Grupo en la ladera' },
] as const;

export function selectedMeetupImage(key: string | undefined) {
  return meetupImages.find(image => image.key === key);
}

export function meetupImage(item: { image_key?: string; sport: string }) {
  return selectedMeetupImage(item.image_key) ?? meetupImages[item.sport === 'running' ? 2 : 1];
}

/** Images no other plan uses yet, so a new plan never repeats a photo while any is free. */
export function freeMeetupImages(usedKeys: readonly string[]) {
  const free = meetupImages.filter(image => !usedKeys.includes(image.key));
  return free.length ? free : [...meetupImages];
}
