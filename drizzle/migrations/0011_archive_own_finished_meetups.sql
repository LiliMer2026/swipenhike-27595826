ALTER TABLE public.meetups ADD COLUMN organizer_archived_at timestamptz;
CREATE FUNCTION public.archive_my_meetup(meetup_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 UPDATE public.meetups SET organizer_archived_at=now()
 WHERE id=meetup_id AND organizer_id=auth.uid() AND organizer_archived_at IS NULL
 AND (status IN ('realizada','cancelada') OR starts_at<=now());
 IF NOT FOUND THEN RAISE EXCEPTION 'No se puede quitar esta quedada'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.archive_my_meetup(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.archive_my_meetup(uuid) TO authenticated;