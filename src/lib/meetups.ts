import { z } from 'zod';
import { MEETUP_IMAGE_KEYS } from './meetup-images';
import type { Database } from '@/integrations/supabase/types';
export type Meetup = Database['public']['Tables']['meetups']['Row'];
export const filtersSchema = z.object({ sport: z.enum(['todos','trekking','running']).default('todos'), women: z.boolean().default(false), day: z.string().default('todos'), pace: z.string().default('todos'), location: z.string().optional() });
export const profileSchema = z.object({ name: z.string().trim().min(2).max(80), gender: z.enum(['mujer','hombre','otro']), pace: z.coerce.number().min(2).max(15), last_km: z.coerce.number().min(0).max(200), last_elevation: z.coerce.number().min(0).max(10000), bio: z.string().max(1000), zone: z.string().max(60).default(''), trek_pace: z.enum(['lento','moderado','rapido']).default('moderado'), adult: z.literal(true), terms: z.literal(true) });
export const meetupSchema = z.object({ image_key:z.enum(MEETUP_IMAGE_KEYS).optional(), image_path:z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/).optional(), title:z.string().trim().min(5).max(100), sport:z.enum(['running','trekking']), starts_at:z.string().refine(v=>new Date(v).getTime()>Date.now(),'Elige una fecha futura'), location:z.string().trim().min(5).max(200), distance:z.coerce.number().positive().max(100), elevation:z.coerce.number().min(0).max(5000), pace:z.coerce.number().min(2).max(15), trek_pace:z.enum(['lento','moderado','rapido']).optional(), spots:z.coerce.number().int().min(1).max(50), car_spots:z.coerce.number().int().min(0).max(8), women_only:z.boolean(), description:z.string().max(2000), safety:z.string().max(2000), route_url:z.union([z.literal(''),z.url().refine(v=>v.startsWith('https://'))]), whatsapp_url:z.url().refine(v=>/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(v),'Usa un enlace de grupo de WhatsApp') }).refine(v=>v.sport!=='trekking'||v.safety.length>=10,'Añade material, hora de vuelta y plan B');
export function canJoin(womenOnly:boolean, gender:string) { return !womenOnly || gender==='mujer'; }
export function filterMeetups(items:Meetup[], filters:z.infer<typeof filtersSchema>) { return items.filter(m=>!m.hidden&&m.status==='activa'&&(filters.sport==='todos'||m.sport===filters.sport)&&(!filters.women||m.women_only)&&(!filters.location||m.location===filters.location)&&(filters.day==='todos'||m.starts_at.slice(0,10)===filters.day)&&(filters.pace==='todos'||m.sport==='trekking'||(filters.pace==='tranquilo'?m.pace>=6:m.pace<6))).sort((a,b)=>a.starts_at.localeCompare(b.starts_at)); }
export function dateLabel(value:string) { return new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'numeric',month:'short',timeZone:'Europe/Madrid'}).format(new Date(value)); }
export function timeLabel(value:string) { return new Intl.DateTimeFormat('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'}).format(new Date(value)); }

export const TREK_PACES = [{ value: 'lento', label: 'Lento' }, { value: 'moderado', label: 'Moderado' }, { value: 'rapido', label: 'Rápido' }] as const;
export const MADRID_ZONES = ['Centro', 'Norte', 'Sur', 'Este', 'Oeste', 'Sierra Norte', 'Sierra de Guadarrama', 'Fuera de Madrid'] as const;
export function trekPaceLabel(value: string | null | undefined) { return TREK_PACES.find(pace => pace.value === value)?.label ?? ''; }
/** Warns when a plan is far from the person's own pace: 1 min/km or more in running, two levels apart in trekking. */
export function paceWarning(meetup: Pick<Meetup, 'sport' | 'pace' | 'trek_pace'>, profile: { pace: number; trek_pace: string }): 'faster' | 'slower' | null {
  if (meetup.sport === 'running') {
    const gap = Number(profile.pace) - Number(meetup.pace);
    return gap >= 1 ? 'faster' : gap <= -1 ? 'slower' : null;
  }
  const levels: string[] = TREK_PACES.map(pace => pace.value);
  const plan = levels.indexOf(meetup.trek_pace ?? ''); const own = levels.indexOf(profile.trek_pace);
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

/** A rejected request or one for a past/cancelled plan can be removed from the sender's list. */
export function canRemoveRequest(status: string, stage: 'proxima' | 'terminada' | 'cancelada' = 'proxima') { return status === 'rechazada' || stage === 'terminada' || stage === 'cancelada'; }
