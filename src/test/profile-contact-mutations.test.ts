import { describe, expect, it, vi } from 'vitest';
import { meetupSchema, profileSchema } from '@/lib/meetups';
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
 const chain = { middleware: (_: unknown) => chain, inputValidator: (_: unknown) => chain, handler: (handler: unknown) => handler };
 return chain;
} }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('@/lib/public-client.server', () => ({ publicClient: vi.fn() }));
import { publishMeetup, saveProfile } from '@/lib/meetups.functions';
const plan = { title: 'Salida de prueba', sport: 'running', starts_at: '2099-01-01T10:00', location: 'Puerta del Retiro', distance: 6, elevation: 0, pace: 6, duration_min: 60, zone: 'Centro', spots: 4, car_spots: 0, women_only: false, description: '', safety: '', route_url: '' };
function database() {
 const upsert = vi.fn(async (_: unknown) => ({ error: null }));
 const insertLink = vi.fn(async (_: unknown) => ({ error: null }));
 const insertPlan = vi.fn((_: unknown) => ({ select: () => ({ single: async () => ({ data: { id: 'new-plan' }, error: null }) }) }));
 const from = vi.fn((table: string) => {
  if (table === 'profiles') return { upsert, select: () => ({ eq: () => ({ single: async () => ({ data: { name: 'Ana', gender: 'mujer', adult: true, terms_at: '2026-01-01' } }) }) }) };
  if (table === 'meetups') return { insert: insertPlan };
  if (table === 'meetup_links') return { insert: insertLink };
  throw new Error(`Unexpected table: ${table}`);
 });
 return { context: { userId: 'viewer', supabase: { from } }, upsert, insertLink, insertPlan };
}
describe('Guardado de perfil y contacto', () => {
 it('guarda edad y datos deportivos vacíos como desconocidos', async () => {
  const db = database();
  const data = profileSchema.parse({ name: 'Ana', gender: 'mujer', age: '34', bio: '', adult: true, terms: true });
  await Reflect.apply(saveProfile, undefined, [{ data, context: db.context }]);
  expect(db.upsert).toHaveBeenCalledWith(expect.objectContaining({ id: 'viewer', age: 34, pace: null, trek_pace: null, last_km: null, last_elevation: null }));
 });
 it('publica sin intentar guardar un enlace vacío', async () => {
  const db = database();
  await Reflect.apply(publishMeetup, undefined, [{ data: meetupSchema.parse(plan), context: db.context }]);
  expect(db.insertPlan).toHaveBeenCalledOnce();
  expect(db.insertLink).not.toHaveBeenCalled();
 });
 it('guarda el enlace pegado normalizado por separado del plan público', async () => {
  const db = database();
  await Reflect.apply(publishMeetup, undefined, [{ data: meetupSchema.parse({ ...plan, whatsapp_url: ' https://chat.whatsapp.com/Test123?mode=ac_t ' }), context: db.context }]);
  expect(db.insertLink).toHaveBeenCalledWith({ meetup_id: 'new-plan', whatsapp_url: 'https://chat.whatsapp.com/Test123' });
  expect(db.insertPlan.mock.calls[0]?.[0]).not.toHaveProperty('whatsapp_url');
 });
});
