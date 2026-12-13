import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { confirmedAttendees } from './plan-attendees';

export const listPlanAttendees = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ meetupId: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase.rpc('meetup_attendees', { p_meetup: data.meetupId });
    if (error) throw new Error('No pudimos cargar quiénes van.');
    const people = confirmedAttendees(rows ?? []);
    const paths = people.flatMap(person => person.avatar_path ? [person.avatar_path] : []);
    const { data: photos } = paths.length ? await context.supabase.storage.from('profile-photos').createSignedUrls(paths, 3600) : { data: [] };
    return people.map(person => ({ id: person.profile_id, name: person.name, organizer: person.is_organizer, photo: photos?.find(photo => photo.path === person.avatar_path)?.signedUrl ?? '' }));
  });