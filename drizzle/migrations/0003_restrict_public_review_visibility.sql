ALTER POLICY reviews_read ON public.reviews
TO anon, authenticated
USING (
  public.profile_visible(from_profile_id)
  AND public.profile_visible(to_profile_id)
  AND EXISTS (
    SELECT 1
    FROM public.meetups AS m
    WHERE m.id = reviews.meetup_id
      AND m.status = 'realizada'
      AND NOT m.hidden
      AND (m.organizer_id IS NULL OR public.profile_visible(m.organizer_id))
  )
);
COMMENT ON POLICY reviews_read ON public.reviews IS 'Public reviews require a completed, non-hidden meetup and non-blocked profiles; no unrestricted read access.';