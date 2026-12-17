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
import pinar from '@/assets/plan-pinar.asset.json';
import river from '@/assets/plan-rio.asset.json';
import valley from '@/assets/plan-valle.asset.json';
import riverRun from '@/assets/plan-running-rio.asset.json';
import parkRun from '@/assets/plan-running-parque.asset.json';
import treeRun from '@/assets/plan-running-arboles.asset.json';
import embalse from '@/assets/plan-embalse.asset.json';
import cumbreOtono from '@/assets/plan-cumbre-otono.asset.json';
import retiroRun from '@/assets/plan-running-retiro.asset.json';
import amanecerRun from '@/assets/plan-running-amanecer.asset.json';
import bosqueNiebla from '@/assets/plan-bosque-niebla.asset.json';
import cascadaSierra from '@/assets/plan-cascada-sierra.asset.json';
import sendaGranito from '@/assets/plan-senda-granito.asset.json';
import refugioNorte from '@/assets/plan-refugio-norte.asset.json';
import atardecerCuerda from '@/assets/plan-atardecer-cuerda.asset.json';
import dehesaRun from '@/assets/plan-running-dehesa.asset.json';
import puenteRun from '@/assets/plan-running-puente.asset.json';
import pistaRun from '@/assets/plan-running-pista.asset.json';
import oesteRun from '@/assets/plan-running-parque-oeste.asset.json';
import valdebebasRun from '@/assets/plan-running-valdebebas.asset.json';

export const MEETUP_IMAGE_KEYS = ['ridge', 'hiking', 'runners', 'park', 'peaks', 'lake', 'lagoon', 'avenue', 'steps', 'street', 'meadow', 'hillside', 'pinar', 'river', 'valley', 'river-run', 'park-run', 'tree-run', 'embalse', 'cumbre-otono', 'retiro-run', 'amanecer-run', 'bosque-niebla', 'cascada-sierra', 'senda-granito', 'refugio-norte', 'atardecer-cuerda', 'dehesa-run', 'puente-run', 'pista-run', 'oeste-run', 'valdebebas-run'] as const;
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
  { key: 'pinar', url: pinar.url, label: 'Camino entre pinos' },
  { key: 'river', url: river.url, label: 'Puente junto al río' },
  { key: 'valley', url: valley.url, label: 'Vistas de la sierra' },
  { key: 'river-run', url: riverRun.url, label: 'Running junto al río' },
  { key: 'park-run', url: parkRun.url, label: 'Carrera al atardecer' },
  { key: 'tree-run', url: treeRun.url, label: 'Running entre árboles' },
  { key: 'embalse', url: embalse.url, label: 'Sendero junto al embalse' },
  { key: 'cumbre-otono', url: cumbreOtono.url, label: 'Cresta de granito en la sierra' },
  { key: 'retiro-run', url: retiroRun.url, label: 'Trote por el parque al atardecer' },
  { key: 'amanecer-run', url: amanecerRun.url, label: 'Running al amanecer junto al río' },
  { key: 'bosque-niebla', url: bosqueNiebla.url, label: 'Sendero entre hayas y niebla' },
  { key: 'cascada-sierra', url: cascadaSierra.url, label: 'Puente sobre arroyo de montaña' },
  { key: 'senda-granito', url: sendaGranito.url, label: 'Senda entre granito en La Pedriza' },
  { key: 'refugio-norte', url: refugioNorte.url, label: 'Refugio de piedra en la sierra' },
  { key: 'atardecer-cuerda', url: atardecerCuerda.url, label: 'Cuerda de montaña al atardecer' },
  { key: 'dehesa-run', url: dehesaRun.url, label: 'Trote entre pinos en la Dehesa' },
  { key: 'puente-run', url: puenteRun.url, label: 'Rodaje nocturno por pasarela' },
  { key: 'pista-run', url: pistaRun.url, label: 'Series en pista exterior' },
  { key: 'oeste-run', url: oesteRun.url, label: 'Carrera matinal en Parque del Oeste' },
  { key: 'valdebebas-run', url: valdebebasRun.url, label: 'Rodaje abierto en Valdebebas' },
] as const;

export function selectedMeetupImage(key: string | undefined) {
  return meetupImages.find(image => image.key === key);
}

/** A photo the organizer uploaded wins over the template key; it is served through the plan's own public image URL. */
export function meetupImage(item: { id?: string; title?: string; image_path?: string | null; image_key?: string; sport: string }) {
  if (item.image_path && item.id) return { key: 'custom', url: `/api/public/meetup-image/${item.id}`, label: item.title ?? 'Foto del plan' } as const;
  return selectedMeetupImage(item.image_key) ?? meetupImages[item.sport === 'running' ? 2 : 1];
}

const TEMPLATE_KEYS: Record<string, readonly MeetupImageKey[]> = {
  trekking: ['ridge', 'hiking', 'meadow', 'hillside'],
  running: ['runners', 'avenue', 'steps', 'street'],
};
/** The short list of cover templates offered when publishing: four per activity. */
export function templateImages(sport: string) {
  const keys = TEMPLATE_KEYS[sport] ?? TEMPLATE_KEYS['trekking'] ?? [];
  return keys.flatMap(key => selectedMeetupImage(key) ?? []);
}
