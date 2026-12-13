ALTER TABLE public.meetups ADD COLUMN gear text[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE FUNCTION public.meetup_going_counts()
RETURNS TABLE (meetup_id uuid, going integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT r.meetup_id, count(*)::integer
  FROM public.requests r JOIN public.meetups m ON m.id = r.meetup_id
  WHERE r.status = 'aceptada' AND NOT m.hidden AND m.starts_at > now()
  GROUP BY r.meetup_id
$$;
REVOKE ALL ON FUNCTION public.meetup_going_counts() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.meetup_going_counts() TO anon, authenticated, service_role;