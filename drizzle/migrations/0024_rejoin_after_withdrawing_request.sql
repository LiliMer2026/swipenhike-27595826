CREATE OR REPLACE FUNCTION public.rejoin_meetup(p_meetup_id uuid, p_contact text, p_level text, p_transport text, p_wants_car boolean)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE r public.requests; free integer; new_status text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sesión necesaria'; END IF;
  IF EXISTS(SELECT 1 FROM public.blocked_profiles WHERE profile_id = auth.uid()) THEN RAISE EXCEPTION 'Cuenta bloqueada'; END IF;
  IF char_length(btrim(p_contact)) NOT BETWEEN 5 AND 150 OR char_length(btrim(p_level)) NOT BETWEEN 2 AND 200 OR char_length(p_transport) NOT BETWEEN 2 AND 100 OR p_wants_car IS NULL THEN RAISE EXCEPTION 'Datos no válidos'; END IF;
  SELECT * INTO r FROM public.requests WHERE meetup_id = p_meetup_id AND profile_id = auth.uid() AND status = 'cancelada' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No hay una solicitud retirada'; END IF;
  SELECT m.spots INTO free FROM public.meetups m JOIN public.profiles p ON p.id = auth.uid()
  WHERE m.id = p_meetup_id AND p.adult AND p.terms_at IS NOT NULL AND m.organizer_id IS DISTINCT FROM p.id
    AND m.status = 'activa' AND m.starts_at > now() AND ((NOT m.women_only) OR p.gender = 'mujer')
    AND NOT m.hidden AND (m.organizer_id IS NULL OR public.profile_visible(m.organizer_id))
  FOR SHARE OF m;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quedada no disponible'; END IF;
  new_status := CASE WHEN free = 0 THEN 'espera' ELSE 'pendiente' END;
  UPDATE public.requests SET contact = btrim(p_contact), level = btrim(p_level), transport = p_transport, wants_car = p_wants_car,
    status = new_status, dismissed_at = NULL, created_at = now() WHERE id = r.id;
  RETURN new_status;
END $function$;
REVOKE ALL ON FUNCTION public.rejoin_meetup(uuid, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rejoin_meetup(uuid, text, text, text, boolean) TO authenticated, service_role;