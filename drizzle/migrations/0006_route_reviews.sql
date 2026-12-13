CREATE TABLE public.route_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meetup_id uuid NOT NULL REFERENCES public.meetups(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stars integer NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '' CHECK (length(comment) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (meetup_id, profile_id)
);
CREATE INDEX route_reviews_profile_id_idx ON public.route_reviews (profile_id);
GRANT SELECT ON public.route_reviews TO anon;
GRANT SELECT, INSERT ON public.route_reviews TO authenticated;
GRANT ALL ON public.route_reviews TO service_role;
ALTER TABLE public.route_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY route_reviews_read ON public.route_reviews FOR SELECT TO anon, authenticated
  USING (public.profile_visible(profile_id) AND EXISTS (SELECT 1 FROM public.meetups m WHERE m.id = route_reviews.meetup_id AND m.status = 'realizada' AND NOT m.hidden AND (m.organizer_id IS NULL OR public.profile_visible(m.organizer_id))));
CREATE POLICY route_reviews_insert ON public.route_reviews FOR INSERT TO authenticated
  WITH CHECK (profile_id = (select auth.uid()) AND meetup_id IN (SELECT r.meetup_id FROM public.requests r JOIN public.meetups m ON m.id = r.meetup_id WHERE r.profile_id = (select auth.uid()) AND r.status = 'aceptada' AND m.status = 'realizada'));