CREATE OR REPLACE FUNCTION public.can_invite_to_meetup(p_meetup uuid, p_invitee uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.meetups m
    WHERE m.id = p_meetup AND m.status = 'activa' AND NOT m.hidden AND m.starts_at > now()
      AND public.profile_visible(auth.uid()) AND public.profile_visible(p_invitee)
      AND (m.organizer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.requests r WHERE r.meetup_id = m.id AND r.profile_id = auth.uid() AND r.status = 'aceptada'))
      AND m.organizer_id IS DISTINCT FROM p_invitee
      AND NOT EXISTS (SELECT 1 FROM public.requests r WHERE r.meetup_id = m.id AND r.profile_id = p_invitee AND r.status <> 'cancelada')
      AND (NOT m.women_only OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_invitee AND p.gender = 'mujer'))
  )
$function$;