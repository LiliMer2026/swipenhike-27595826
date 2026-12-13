ALTER TABLE public.requests ADD COLUMN dismissed_at timestamptz;

CREATE FUNCTION public.dismiss_request(request_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.requests r SET dismissed_at = now()
  WHERE r.id = request_id AND r.profile_id = auth.uid() AND r.dismissed_at IS NULL
    AND (r.status = 'rechazada' OR EXISTS (SELECT 1 FROM public.meetups m WHERE m.id = r.meetup_id
      AND (m.status IN ('realizada', 'cancelada') OR m.starts_at <= now())));
  IF NOT FOUND THEN RAISE EXCEPTION 'No se puede eliminar esta solicitud'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.dismiss_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dismiss_request(uuid) TO authenticated;

DROP POLICY requests_delete_rejected ON public.requests;
REVOKE DELETE ON public.requests FROM authenticated;