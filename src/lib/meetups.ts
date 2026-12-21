import { z } from 'zod';
import { MEETUP_IMAGE_KEYS } from './meetup-images';
import { distanceKm, meetupPoint, type Point } from './geo';
import { matchesDay,planStage } from './plan-calendar';
import type { Database } from '@/integrations/supabase/types';
/** `going` (accepted people) only comes with the public discovery list. */
export type Meetup = Database['public']['Tables']['meetups']['Row'] & { going?: number };
export const TERRAINS = [{ value: 'asfalto', label: 'Asfalto' }, { value: 'pista', label: 'Pista o camino ancho' }, { value: 'sendero', label: 'Sendero' }, { value: 'tecnico', label: 'Montaña con tramos técnicos' }, { value: 'mixto', label: 'Mixto' }] as const;
export function terrainLabel(value: string | null | undefined) { return TERRAINS.find(terrain => terrain.value === value)?.label ?? ''; }
/** Suggested gear per sport; the organizer's picks become the checklist for people who join. */
export const GEAR_TAGS = {
  trekking: ['Calzado de montaña', 'Agua (1,5 L)', 'Comida', 'Chubasquero o cortavientos', 'Ropa de abrigo', 'Gorra y crema solar', 'Bastones', 'Frontal', 'Botiquín', 'Móvil con batería'],
  running: ['Zapatillas de running', 'Agua', 'Cortavientos', 'Gorra y crema solar', 'Frontal o luz', 'Ropa de cambio', 'Móvil con batería'],
} as const;
export function gearSuggestions(sport: string): readonly string[] { return sport === 'running' ? GEAR_TAGS.running : GEAR_TAGS.trekking; }
const ALL_GEAR: readonly string[] = [...GEAR_TAGS.trekking, ...GEAR_TAGS.running];
/** Keeps only the suggested tags that belong to the plan's sport, without repeats. */
export function cleanGear(sport: string, gear: readonly string[]) { const allowed = gearSuggestions(sport); return [...new Set(gear)].filter(tag => allowed.includes(tag)); }
/** People with a place: accepted requests plus the organizer when the plan has one. */
export function goingCount(m: Pick<Meetup, 'going' | 'organizer_id'>) { return (m.going ?? 0) + (m.organizer_id ? 1 : 0); }
export function goingLabel(m: Pick<Meetup, 'going' | 'organizer_id'>) {
  const people = goingCount(m);
  return people === 0 ? 'Sé la primera persona en apuntarte' : people === 1 ? '1 persona apuntada' : `${people} personas apuntadas`;
}
export const filtersSchema = z.object({ view: z.string().default('swipe').catch('swipe'), sport: z.enum(['todos','trekking','running']).default('todos'), women: z.boolean().default(false), day: z.string().default('todos'), pace: z.string().default('todos'), location: z.string().optional(), zone: z.string().default('todos').catch('todos'), near: z.string().default('todos').catch('todos'), km: z.string().default('todos').catch('todos'), climb: z.string().default('todos').catch('todos'), time: z.string().default('todos').catch('todos') });
export type MeetupFilters = Pick<z.infer<typeof filtersSchema>, 'sport' | 'women' | 'day' | 'pace'> & Partial<Pick<z.infer<typeof filtersSchema>, 'location' | 'zone' | 'near' | 'km' | 'climb' | 'time'>>;
/** Empty optional profile fields stay unknown, never an invented pace or distance. */
const blankToNull = (value: unknown) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '') ? null : value;
export const profileSchema = z.object({ name: z.string().trim().min(2).max(80), gender: z.enum(['mujer','hombre','otro']), age: z.preprocess(blankToNull, z.coerce.number().int().min(18).max(120).nullable()), pace: z.preprocess(blankToNull, z.coerce.number().min(2).max(15).nullable()), last_km: z.preprocess(blankToNull, z.coerce.number().min(0).max(200).nullable()), last_elevation: z.preprocess(blankToNull, z.coerce.number().int().min(0).max(10000).nullable()), bio: z.string().max(1000), zone: z.string().max(60).default(''), trek_pace: z.preprocess(blankToNull, z.enum(['lento','moderado','rapido']).nullable()), adult: z.literal(true), terms: z.literal(true) });
/** Accept pasted group invitations with sharing parameters, but store only their safe canonical URL. */
export function whatsappGroupUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.hostname !== 'chat.whatsapp.com' || url.port || url.username || url.password || !/^\/[A-Za-z0-9]+\/?$/.test(url.pathname)) return null;
    return `https://chat.whatsapp.com/${url.pathname.split('/')[1]}`;
  } catch { return null; }
}
const whatsappSchema = z.string().trim().max(500).refine(value => value === '' || whatsappGroupUrl(value) !== null, 'Pega un enlace de grupo de WhatsApp válido (https://chat.whatsapp.com/…)').transform(value => value ? whatsappGroupUrl(value)! : '').default('');
export const meetupSchema = z.object({ image_key:z.enum(MEETUP_IMAGE_KEYS).optional(), image_path:z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/).optional(), title:z.string().trim().min(5).max(100), sport:z.enum(['running','trekking']), starts_at:z.string().refine(v=>new Date(v).getTime()>Date.now(),'Elige una fecha futura'), location:z.string().trim().min(5).max(200), distance:z.coerce.number().positive().max(100), elevation:z.coerce.number().min(0).max(5000), pace:z.coerce.number().min(2).max(15), trek_pace:z.enum(['lento','moderado','rapido']).optional(), duration_min:z.coerce.number('Indica la duración estimada').int().min(15,'Indica la duración estimada').max(1440), zone:z.enum(['Centro','Norte','Sur','Este','Oeste','Sierra Norte','Sierra de Guadarrama','Fuera de Madrid'],'Elige la zona de salida'), spots:z.coerce.number().int().min(1).max(50), car_spots:z.coerce.number().int().min(0).max(8), women_only:z.boolean(), no_children:z.boolean().default(false), terrain:z.union([z.literal(''),z.enum(['asfalto','pista','sendero','tecnico','mixto'])]).default(''), gear:z.array(z.string().refine(tag=>ALL_GEAR.includes(tag),'Elige el material de la lista')).max(20).default([]), description:z.string().max(2000), safety:z.string().max(2000), route_url:z.union([z.literal(''),z.url().refine(v=>v.startsWith('https://'))]), whatsapp_url:whatsappSchema }).refine(v=>v.sport!=='trekking'||v.safety.length>=10,'Añade material, hora de vuelta y plan B');
export function canJoin(womenOnly:boolean, gender:string) { return !womenOnly || gender==='mujer'; }
/** Says why a join request was refused, from the database's reason, so the sender knows what to do next. */
export function joinFailureMessage(reason: string | null | undefined) {
  const text = reason ?? '';
  if (text.includes('No hay una solicitud retirada')) return 'Ya enviaste una solicitud para este plan. Puedes verla en Mis planes.';
  if (text.includes('Quedada no disponible')) return 'Este plan ya no admite solicitudes.';
  if (text.includes('Cuenta bloqueada')) return 'Tu cuenta no puede enviar solicitudes ahora mismo.';
  if (text.includes('row-level security')) return 'No puedes apuntarte a este plan. Revisa que tu perfil esté completo.';
  return 'No se pudo enviar la solicitud. Inténtalo de nuevo en unos segundos.';
}
/** Filter bands: a value matches when it is above `min` and at most `max`. */
export const RANGE_FILTERS = {
  km: [{ value: 'corta', label: 'Hasta 8 km', min: 0, max: 8 }, { value: 'media', label: 'De 8 a 15 km', min: 8, max: 15 }, { value: 'larga', label: 'Más de 15 km', min: 15, max: Infinity }],
  climb: [{ value: 'llano', label: 'Hasta 200 m', min: -1, max: 200 }, { value: 'medio', label: 'De 200 a 500 m', min: 200, max: 500 }, { value: 'fuerte', label: 'Más de 500 m', min: 500, max: Infinity }],
  time: [{ value: 'corta', label: 'Hasta 2 h', min: 0, max: 120 }, { value: 'media', label: 'De 2 a 4 h', min: 120, max: 240 }, { value: 'larga', label: 'Más de 4 h', min: 240, max: Infinity }],
} as const;
export const NEAR_OPTIONS = [{ value: '10', label: 'A menos de 10 km' }, { value: '30', label: 'A menos de 30 km' }, { value: '60', label: 'A menos de 60 km' }] as const;
function inRange(kind: keyof typeof RANGE_FILTERS, choice: string | undefined, value: number | null) {
  const band = RANGE_FILTERS[kind].find(option => option.value === choice);
  return !band || (value !== null && value > band.min && value <= band.max);
}
/** Distance filter only applies once we know where the person is; plans with no known start point are left out then. */
function isNear(m: Meetup, near: string | undefined, position: Point | null | undefined) {
  const limit = Number(near);
  if (!position || !Number.isFinite(limit) || limit <= 0) return true;
  const point = meetupPoint(m);
  return point !== null && distanceKm(position, point) <= limit;
}
/** Shared level names. Trekking stores lento/moderado/rapido; running is banded by min/km (6:30 or slower, 5:30 to 6:30, faster). */
export const PACE_LEVELS = [{ value: 'iniciacion', label: 'Iniciación' }, { value: 'intermedio', label: 'Intermedio' }, { value: 'avanzado', label: 'Avanzado' }] as const;
export type PaceLevel = typeof PACE_LEVELS[number]['value'];
/** Formats decimal min/km pace as m:ss, e.g. 6.5 -> "6:30", 6 -> "6:00". */
export function paceLabel(pace: number | string | null | undefined) {
  const value = Number(pace);
  if (!Number.isFinite(value) || value <= 0) return '';
  const totalSeconds = Math.round(value * 60);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}
export function paceLevel(m: Pick<Meetup, 'sport' | 'pace' | 'trek_pace'>): PaceLevel | null {
  if (m.sport === 'running') { const pace = Number(m.pace); return pace >= 6.5 ? 'iniciacion' : pace >= 5.5 ? 'intermedio' : 'avanzado'; }
  return m.trek_pace === 'lento' ? 'iniciacion' : m.trek_pace === 'moderado' ? 'intermedio' : m.trek_pace === 'rapido' ? 'avanzado' : null;
}
function plain(value: string) { return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
/** Free-text start filter: matches the zone or the meeting point, ignoring accents and case. */
export function matchesPlace(m: Pick<Meetup, 'location' | 'zone'>, text: string | undefined) {
  const wanted = plain(text ?? '');
  return !wanted || plain(m.location).includes(wanted) || plain(m.zone ?? '').includes(wanted);
}
/** Autocomplete options: zones first, then the meeting points of the visible plans. */
export function placeSuggestions(items: Pick<Meetup, 'location' | 'zone'>[], text: string, limit = 6) {
  const zones = [...new Set(items.map(item => item.zone).filter((zone): zone is string => Boolean(zone)))].sort((a, b) => a.localeCompare(b, 'es'));
  const points = [...new Set(items.map(item => item.location))].filter(point => !zones.includes(point)).sort((a, b) => a.localeCompare(b, 'es'));
  const wanted = plain(text);
  return [...zones, ...points].filter(option => !wanted || plain(option).includes(wanted)).slice(0, limit);
}
function matchesPace(m: Meetup, pace: string) { return !PACE_LEVELS.some(level => level.value === pace) || paceLevel(m) === pace; }
export function filterMeetups(items:Meetup[], filters:MeetupFilters, position?: Point | null, now: number = Date.now()) { return items.filter(m=>!m.hidden&&m.status==='activa'&&(filters.sport==='todos'||m.sport===filters.sport)&&(!filters.women||m.women_only)&&matchesPlace(m,filters.location)&&(!filters.zone||filters.zone==='todos'||m.zone===filters.zone)&&matchesDay(m.starts_at,filters.day,now)&&matchesPace(m,filters.pace)&&inRange('km',filters.km,Number(m.distance))&&inRange('climb',filters.climb,m.elevation)&&inRange('time',filters.time,m.duration_min)&&isNear(m,filters.near,position)).sort((a,b)=>a.starts_at.localeCompare(b.starts_at)); }
/** "3 h 30 min", "45 min"; empty when the plan has no estimate. */
export function durationLabel(minutes: number | null | undefined) {
  if (!minutes || minutes <= 0) return '';
  const h = Math.floor(minutes / 60); const m = minutes % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}
/** Message shared to WhatsApp groups: the plan in one glance plus its link. Never includes the private group link. */
export function shareText(meetup: Pick<Meetup, 'title' | 'starts_at' | 'location' | 'distance' | 'duration_min' | 'sport'>, url: string) {
  const facts = [`${meetup.distance} km`, durationLabel(meetup.duration_min)].filter(Boolean).join(' · ');
  return `${meetup.sport === 'running' ? 'Running' : 'Trekking'}: ${meetup.title}\n${dateLabel(meetup.starts_at)} · ${timeLabel(meetup.starts_at)} · ${meetup.location}\n${facts}\n${url}`;
}
export function dateLabel(value:string) { return new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'numeric',month:'short',timeZone:'Europe/Madrid'}).format(new Date(value)); }
export function timeLabel(value:string) { return new Intl.DateTimeFormat('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'}).format(new Date(value)); }

/** Stored values stay lento/moderado/rapido; people see Iniciación, Intermedio and Avanzado. */
export const TREK_PACES = [{ value: 'lento', label: 'Iniciación' }, { value: 'moderado', label: 'Intermedio' }, { value: 'rapido', label: 'Avanzado' }] as const;
export const MADRID_ZONES = ['Centro', 'Norte', 'Sur', 'Este', 'Oeste', 'Sierra Norte', 'Sierra de Guadarrama', 'Fuera de Madrid'] as const;
export function trekPaceLabel(value: string | null | undefined) { return TREK_PACES.find(pace => pace.value === value)?.label ?? ''; }
/** Warns when a plan is far from the person's own pace: 1 min/km or more in running, two levels apart in trekking. */
export function paceWarning(meetup: Pick<Meetup, 'sport' | 'pace' | 'trek_pace'>, profile: { pace: number | null; trek_pace: string | null }): 'faster' | 'slower' | null {
  if (meetup.sport === 'running') {
    if (profile.pace === null) return null;
    const gap = Number(profile.pace) - Number(meetup.pace);
    return gap >= 1 ? 'faster' : gap <= -1 ? 'slower' : null;
  }
  const levels: string[] = TREK_PACES.map(pace => pace.value);
  const plan = levels.indexOf(meetup.trek_pace ?? ''); const own = levels.indexOf(profile.trek_pace ?? '');
  if (plan < 0 || own < 0) return null;
  return plan - own >= 2 ? 'faster' : own - plan >= 2 ? 'slower' : null;
}
export const TRANSPORT_OPTIONS = [{ value: 'propio', label: 'Voy por mi cuenta' }, { value: 'publico', label: 'Transporte público' }, { value: 'coche_propio', label: 'Voy en mi coche' }, { value: 'coche_ofrezco', label: 'Voy en mi coche y ofrezco plazas' }, { value: 'coche', label: 'Necesito plaza de coche' }] as const;
export function transportLabel(value: string) { return TRANSPORT_OPTIONS.find(option => option.value === value)?.label ?? value; }
/** "Necesito plaza de coche" is only offered while the organizer still has car seats. */
export function transportOptions(carSpots: number) { return TRANSPORT_OPTIONS.filter(option => option.value !== 'coche' || carSpots > 0); }

// Album stories are your own: plans you organize or were accepted into, never cancelled ones.
export function ownStories<T extends { id: string; organizer_id: string | null; status: string }>(plans: T[], requests: { meetup_id: string; status: string }[], userId: string) {
  const joined = new Set(requests.filter(row => row.status === 'aceptada').map(row => row.meetup_id));
  return plans.filter(plan => plan.status !== 'cancelada' && (plan.organizer_id === userId || joined.has(plan.id)));
}

/** A rejected or withdrawn request, or one for a past/cancelled plan, can be removed from the sender's list. */
export function canRemoveRequest(status: string, stage: 'proxima' | 'terminada' | 'cancelada' = 'proxima') { return status === 'rechazada' || status === 'cancelada' || stage === 'terminada' || stage === 'cancelada'; }
/** While the plan is still ahead, the sender can withdraw a pending, accepted or waiting-list request. */
export function canLeaveRequest(status: string, stage: 'proxima' | 'terminada' | 'cancelada') { return stage === 'proxima' && ['pendiente', 'aceptada', 'espera'].includes(status); }
/** A full group takes no direct requests: new ones join the waiting list. */
export function isFull(meetup: Pick<Meetup, 'spots'>) { return meetup.spots <= 0; }

/** Editing preserves historical dates and allows an already full group. */
export const editMeetupSchema = z.object(meetupSchema.shape).omit({whatsapp_url:true}).extend({
 starts_at:z.string().refine(v=>Number.isFinite(new Date(v).getTime()),'Elige una fecha válida'),
 spots:z.coerce.number().int().min(0).max(50),
}).refine(v=>v.sport!=='trekking'||v.safety.length>=10,'Añade material, hora de vuelta y plan B');
export function canEditMeetup(meetup:Pick<Meetup,'organizer_id'|'status'|'starts_at'>,userId:string|null|undefined,now=Date.now()){return !!userId&&meetup.organizer_id===userId&&planStage(meetup,now)!=='terminada';}
export function canReportMeetup(meetup:Pick<Meetup,'organizer_id'>,userId:string|null|undefined){return !!userId&&meetup.organizer_id!==userId;}
export function validEditedDate(next:string,previous:string,now=Date.now()){return new Date(next).getTime()===new Date(previous).getTime()||new Date(next).getTime()>now;}
