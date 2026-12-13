import type { Meetup } from './meetups';
import { meetupImage, selectedMeetupImage } from './meetup-images';
import ridge from '@/assets/sendero-cresta.asset.json';
import hiking from '@/assets/caminata-montana.asset.json';
import running from '@/assets/running-grupo.asset.json';
import park from '@/assets/parque-estanque.asset.json';
import peaks from '@/assets/paisaje-cumbres.asset.json';

// Decorative paths only: these are not GPS tracks or verified meetup routes.
const presentations = [
  { image: running.url, alt: 'Grupo de personas corriendo', path: 'M105 22 C175 50 190 100 164 148 S70 152 61 208 S165 233 175 282 S81 316 76 355 S165 386 190 418' },
  { image: park.url, alt: 'Estanque de un parque', path: 'M105 22 L165 62 Q205 88 169 118 L65 175 Q30 200 66 228 L177 298 Q210 330 164 354 L90 386 Q70 407 190 418' },
  { image: ridge.url, alt: 'Senderista en una cresta verde', path: 'M105 22 L68 70 L132 112 L79 161 L172 208 L113 247 L172 294 L91 342 L145 371 L190 418' },
  { image: hiking.url, alt: 'Senderistas entre montañas', path: 'M105 22 C34 65 202 80 130 126 S37 175 94 214 S196 252 125 294 S50 352 110 377 L190 418' },
  { image: peaks.url, alt: 'Cumbres verdes y rocosas', path: 'M105 22 L148 76 L86 127 Q48 155 122 184 L176 237 L101 280 Q63 315 136 340 L190 418' },
] as const;

// Builds a different decorative zigzag per plan so no two stories share a drawing.
function decorativePath(seed: number) {
  let state = seed || 1;
  const next = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  const points = Array.from({ length: 7 }, (_, index) => {
    const side = index % 2 === 0 ? 1 : -1;
    return `${Math.round(120 + side * (30 + next() * 62))} ${Math.round(70 + index * 49 + next() * 20)}`;
  });
  return `M105 22 L${points.join(' L')} L190 418`;
}
function illustrativePresentation(item: Pick<Meetup, 'id' | 'title' | 'location' | 'sport'>) {
  const place = `${item.title} ${item.location}`.toLowerCase();
  if (place.includes('retiro')) return presentations[0];
  if (place.includes('río') || place.includes('rio')) return presentations[1];
  if (place.includes('pedriza')) return presentations[2];
  if (place.includes('cercedilla')) return presentations[3];
  const hash = [...item.id].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0);
  const choices = item.sport === 'running' ? presentations.slice(0, 2) : presentations.slice(2);
  const base = choices[hash % choices.length] ?? presentations[4];
  return { ...base, path: decorativePath(hash) };
}
export function storyPresentation(item: Pick<Meetup, 'id' | 'title' | 'location' | 'sport'> & { image_key?: string; image_path?: string | null }) {
  const presentation = illustrativePresentation(item);
  const chosen = item.image_path || selectedMeetupImage(item.image_key) ? meetupImage(item) : undefined;
  return chosen ? { ...presentation, image: chosen.url, alt: chosen.label } : presentation;
}
