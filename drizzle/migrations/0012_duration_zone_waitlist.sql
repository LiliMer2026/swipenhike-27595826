ALTER TABLE public.meetups
  ADD COLUMN duration_min integer CHECK (duration_min IS NULL OR duration_min BETWEEN 15 AND 1440),
  ADD COLUMN zone text,
  ADD COLUMN lat double precision CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  ADD COLUMN lng double precision CHECK (lng IS NULL OR lng BETWEEN -180 AND 180);

UPDATE public.meetups SET duration_min = CASE WHEN sport = 'running'
  THEN GREATEST(15, (round(distance * pace / 5) * 5)::int)
  ELSE GREATEST(30, (round((distance / 4.0 + elevation / 600.0) * 4) * 15)::int) END;

UPDATE public.meetups SET zone = 'Centro', lat = 40.4199, lng = -3.6887 WHERE location LIKE 'Puerta de Alcalá%';
UPDATE public.meetups SET zone = 'Oeste', lat = 40.4189, lng = -3.7340 WHERE location LIKE 'Lago de la Casa de Campo%';
UPDATE public.meetups SET zone = 'Centro', lat = 40.4139, lng = -3.7222 WHERE location LIKE 'Puente de Segovia%';
UPDATE public.meetups SET zone = 'Norte', lat = 40.4669, lng = -3.6893 WHERE location LIKE 'Plaza de Castilla%';
UPDATE public.meetups SET zone = 'Norte', lat = 40.4553, lng = -3.7090 WHERE location LIKE 'Metro Francos Rodríguez%';
UPDATE public.meetups SET zone = 'Sierra de Guadarrama', lat = 40.7497, lng = -3.8870 WHERE location LIKE 'Canto Cochino%';
UPDATE public.meetups SET zone = 'Sierra de Guadarrama', lat = 40.7376, lng = -4.0670 WHERE location LIKE 'Estación de Cercedilla%';
UPDATE public.meetups SET zone = 'Sierra de Guadarrama', lat = 40.8236, lng = -3.9614 WHERE location LIKE 'Puerto de Cotos%';
UPDATE public.meetups SET zone = 'Sierra de Guadarrama', lat = 40.7600, lng = -3.9870 WHERE location LIKE 'Aparcamiento de La Barranca%';
UPDATE public.meetups SET zone = 'Sierra de Guadarrama', lat = 40.7870, lng = -4.0040 WHERE location LIKE 'Puerto de Navacerrada%';
UPDATE public.meetups SET zone = 'Sierra de Guadarrama', lat = 40.7650, lng = -4.0700 WHERE location LIKE 'Las Dehesas%';

CREATE INDEX meetups_zone_idx ON public.meetups (zone);

ALTER TABLE public.requests DROP CONSTRAINT requests_status_check;
ALTER TABLE public.requests ADD CONSTRAINT requests_status_check CHECK (status = ANY (ARRAY['pendiente','aceptada','rechazada','cancelada','espera']));
CREATE INDEX IF NOT EXISTS requests_meetup_status_idx ON public.requests (meetup_id, status, created_at);

-- The database, not the sender, decides whether a new request is pending or goes to the waiting list.
CREATE OR REPLACE FUNCTION public.guard_request() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE free integer;
BEGIN
  IF EXISTS(SELECT 1 FROM public.meetups WHERE id=NEW.meetup_id AND (hidden OR (organizer_id IS NOT NULL AND NOT public.profile_visible(organizer_id)))) THEN RAISE EXCEPTION 'Quedada no disponible'; END IF;
  SELECT spots INTO free FROM public.meetups WHERE id=NEW.meetup_id FOR SHARE;
  NEW.status := CASE WHEN free = 0 THEN 'espera' ELSE 'pendiente' END;
  RETURN NEW;
END $function$;

DROP POLICY requests_insert ON public.requests;
CREATE POLICY requests_insert ON public.requests FOR INSERT TO authenticated WITH CHECK (
  profile_id = (SELECT auth.uid()) AND status IN ('pendiente','espera') AND EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.meetups m ON m.id = requests.meetup_id
    WHERE p.id = (SELECT auth.uid()) AND p.adult AND p.terms_at IS NOT NULL AND m.organizer_id IS DISTINCT FROM p.id
      AND m.status = 'activa' AND m.starts_at > now() AND (NOT m.women_only OR p.gender = 'mujer')));

CREATE OR REPLACE FUNCTION public.leave_meetup(request_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE r public.requests; m public.meetups;
BEGIN
  SELECT * INTO r FROM public.requests WHERE id = request_id AND profile_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Solicitud no encontrada'; END IF;
  SELECT * INTO m FROM public.meetups WHERE id = r.meetup_id FOR UPDATE;
  IF r.status NOT IN ('pendiente','aceptada','espera') OR m.starts_at <= now() OR m.status IN ('realizada','cancelada') THEN RAISE EXCEPTION 'No se puede retirar esta solicitud'; END IF;
  IF r.status = 'aceptada' THEN
    UPDATE public.meetups SET spots = spots + 1, car_spots = car_spots + CASE WHEN r.wants_car THEN 1 ELSE 0 END WHERE id = m.id;
    UPDATE public.requests SET status = 'pendiente' WHERE id = (SELECT id FROM public.requests WHERE meetup_id = m.id AND status = 'espera' ORDER BY created_at, id LIMIT 1);
  END IF;
  UPDATE public.requests SET status = 'cancelada' WHERE id = r.id;
END $function$;
REVOKE ALL ON FUNCTION public.leave_meetup(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_meetup(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.waitlist_position(p_meetup uuid) RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT (SELECT count(*)::int FROM public.requests o WHERE o.meetup_id = mine.meetup_id AND o.status = 'espera' AND (o.created_at, o.id) <= (mine.created_at, mine.id))
  FROM public.requests mine WHERE mine.meetup_id = p_meetup AND mine.profile_id = auth.uid() AND mine.status = 'espera'
$function$;
REVOKE ALL ON FUNCTION public.waitlist_position(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.waitlist_position(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.dismiss_request(request_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
  UPDATE public.requests r SET dismissed_at = now()
  WHERE r.id = request_id AND r.profile_id = auth.uid() AND r.dismissed_at IS NULL
    AND (r.status IN ('rechazada','cancelada') OR EXISTS (SELECT 1 FROM public.meetups m WHERE m.id = r.meetup_id
      AND (m.status IN ('realizada', 'cancelada') OR m.starts_at <= now())));
  IF NOT FOUND THEN RAISE EXCEPTION 'No se puede eliminar esta solicitud'; END IF;
END $function$;