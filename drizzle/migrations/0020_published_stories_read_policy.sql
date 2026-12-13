ALTER POLICY published_stories_read ON public.published_stories TO anon;
ALTER POLICY published_stories_read_own ON public.published_stories USING (
 profile_id=(SELECT auth.uid()) OR (public.profile_visible(profile_id) AND EXISTS(SELECT 1 FROM public.meetups m WHERE m.id=meetup_id AND NOT m.hidden AND (m.organizer_id IS NULL OR public.profile_visible(m.organizer_id))))
);