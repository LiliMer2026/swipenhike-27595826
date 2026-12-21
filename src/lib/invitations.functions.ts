import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { nameSearchPattern } from './invitations';
import { compatibleProfiles } from './community';

export const searchInvitees = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ meetupId: z.uuid(), text: z.string().trim().min(2).max(60) }))
  .handler(async ({ data, context }) => {
    const [people, sent] = await Promise.all([
      context.supabase.from('profiles').select('id,name,zone').ilike('name', nameSearchPattern(data.text)).neq('id', context.userId).order('name').limit(8),
      context.supabase.from('invitations').select('invitee_id').eq('meetup_id', data.meetupId).eq('inviter_id', context.userId),
    ]);
    if (people.error) throw new Error('No pudimos buscar personas.');
    const invited = new Set((sent.data ?? []).map(row => row.invitee_id));
    return people.data.map(person => ({ id: person.id, name: person.name, zone: person.zone ?? '', invited: invited.has(person.id) }));
  });
export const sendInvitation = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ meetupId: z.uuid(), inviteeId: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('invitations').insert({ meetup_id: data.meetupId, inviter_id: context.userId, invitee_id: data.inviteeId });
    if (error) throw new Error(error.code === '23505' ? 'Esta persona ya tiene una invitación a esta quedada.' : 'No se puede invitar a esta persona: quizá ya está apuntada o la quedada no admite invitaciones.');
    return true;
  });
export const listInvitations = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: rows, error } = await context.supabase.from('invitations').select('id,meetup_id,inviter_id,created_at').eq('invitee_id', context.userId).eq('status', 'pendiente').order('created_at', { ascending: false }).limit(50);
    if (error) throw new Error('No pudimos cargar tus invitaciones.');
    if (!rows.length) return [];
    const [plans, people, mine] = await Promise.all([
      context.supabase.from('meetups').select('*').in('id', rows.map(row => row.meetup_id)),
      context.supabase.from('profiles').select('id,name').in('id', rows.map(row => row.inviter_id)),
      context.supabase.from('requests').select('meetup_id').eq('profile_id', context.userId).neq('status', 'cancelada').in('meetup_id', rows.map(row => row.meetup_id)),
    ]);
    const requested = new Set((mine.data ?? []).map(row => row.meetup_id));
    return rows.flatMap(row => {
      const meetup = plans.data?.find(plan => plan.id === row.meetup_id);
      if (!meetup || requested.has(row.meetup_id) || meetup.status !== 'activa' || new Date(meetup.starts_at).getTime() <= Date.now()) return [];
      return [{ id: row.id, meetup, inviter: people.data?.find(person => person.id === row.inviter_id)?.name ?? 'Alguien' }];
    });
  });
export const respondInvitation = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid(), accept: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { data: done, error } = await context.supabase.rpc('respond_invitation', { p_invitation: data.id, p_accept: data.accept });
    if (error || !done) throw new Error('No pudimos responder a la invitación.');
    return true;
  });
export const listCompatibleProfiles = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: me } = await context.supabase.from('profiles').select('zone,pace,trek_pace').eq('id', context.userId).maybeSingle();
    if (!me) return { hasProfile: false, people: [] };
    const { data: others, error } = await context.supabase.from('profiles').select('id,name,zone,pace,trek_pace,avatar_path').neq('id', context.userId).not('terms_at', 'is', null).limit(300);
    if (error) throw new Error('No pudimos cargar los perfiles compatibles.');
    const dismissedIds: string[] = [];
    for (let offset = 0; ; offset += 200) {
      const { data: dismissed, error: dismissedError } = await context.supabase.from('profile_suggestion_dismissals').select('suggested_profile_id').eq('profile_id', context.userId).order('suggested_profile_id').range(offset, offset + 199);
      if (dismissedError) throw new Error('No pudimos cargar tus sugerencias.');
      dismissedIds.push(...dismissed.map(row => row.suggested_profile_id));
      if (dismissed.length < 200) break;
    }
    const matches = compatibleProfiles(me, others, 12, dismissedIds);
    const paths = matches.flatMap(({ person }) => person.avatar_path ? [person.avatar_path] : []);
    const { data: signed } = paths.length ? await context.supabase.storage.from('profile-photos').createSignedUrls(paths, 3600) : { data: [] };
    const people = matches.map(({ person, reasons }) => ({ id: person.id, name: person.name, zone: person.zone, pace: person.pace, trek_pace: person.trek_pace, reasons, photo: signed?.find(item => item.path === person.avatar_path)?.signedUrl ?? '' }));
    return { hasProfile: true, people };
  });
/** Upcoming open plans the caller may invite to (organizer or accepted), with whether this person is already invited by them. */
export const listInvitablePlans = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ inviteeId: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { data: requests } = await context.supabase.from('requests').select('meetup_id').eq('profile_id', context.userId).eq('status', 'aceptada').limit(200);
    const joined = (requests ?? []).map(row => row.meetup_id);
    const base = context.supabase.from('meetups').select('id,title,starts_at,location,sport').eq('status', 'activa').gt('starts_at', new Date().toISOString()).order('starts_at').limit(40);
    const [{ data: plans, error }, sent] = await Promise.all([
      joined.length ? base.or(`organizer_id.eq.${context.userId},id.in.(${joined.join(',')})`) : base.eq('organizer_id', context.userId),
      context.supabase.from('invitations').select('meetup_id').eq('inviter_id', context.userId).eq('invitee_id', data.inviteeId),
    ]);
    if (error) throw new Error('No pudimos cargar tus quedadas.');
    const invited = new Set((sent.data ?? []).map(row => row.meetup_id));
    return plans.map(plan => ({ ...plan, invited: invited.has(plan.id) }));
  });

export const dismissProfileSuggestion = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ profileId: z.uuid() }))
  .handler(async ({ data, context }) => {
    if (data.profileId === context.userId) throw new Error('No puedes eliminar tu propio perfil como sugerencia.');
    const { error } = await context.supabase.from('profile_suggestion_dismissals').upsert({ profile_id: context.userId, suggested_profile_id: data.profileId }, { onConflict: 'profile_id,suggested_profile_id', ignoreDuplicates: true });
    if (error) throw new Error('No se pudo eliminar la sugerencia. Inténtalo de nuevo.');
    return true;
  });
export const restoreProfileSuggestion = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ profileId: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('profile_suggestion_dismissals').delete().eq('profile_id', context.userId).eq('suggested_profile_id', data.profileId);
    if (error) throw new Error('No se pudo recuperar la sugerencia.');
    return true;
  });
