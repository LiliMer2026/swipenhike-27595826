DROP POLICY requests_insert ON public.requests;
CREATE POLICY requests_insert ON public.requests FOR INSERT TO authenticated
  WITH CHECK (profile_id = (SELECT auth.uid()) AND status = 'pendiente' AND EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.meetups m ON m.id = requests.meetup_id
    WHERE p.id = (SELECT auth.uid()) AND p.adult AND p.terms_at IS NOT NULL
      AND m.organizer_id IS DISTINCT FROM p.id AND m.status = 'activa' AND m.spots > 0 AND m.starts_at > now()
      AND (NOT m.women_only OR p.gender = 'mujer')));