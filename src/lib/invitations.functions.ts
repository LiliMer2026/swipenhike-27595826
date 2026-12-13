import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { nameSearchPattern } from './invitations';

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
      context.supabase.from('requests').select('meetup_id').eq('profile_id', context.userId).in('meetup_id', rows.map(row => row.meetup_id)),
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
