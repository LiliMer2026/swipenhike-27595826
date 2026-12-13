ALTER TABLE public.meetups ADD COLUMN trek_pace text CHECK (trek_pace IS NULL OR trek_pace IN ('lento','moderado','rapido'));
ALTER TABLE public.profiles ADD COLUMN zone text NOT NULL DEFAULT '' CHECK (char_length(zone) <= 60);
ALTER TABLE public.profiles ADD COLUMN trek_pace text NOT NULL DEFAULT 'moderado' CHECK (trek_pace IN ('lento','moderado','rapido'));

CREATE TABLE public.saved_stories (
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meetup_id uuid NOT NULL REFERENCES public.meetups(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, meetup_id)
);
CREATE INDEX saved_stories_meetup_id_idx ON public.saved_stories (meetup_id);
GRANT SELECT, INSERT, DELETE ON public.saved_stories TO authenticated;
GRANT ALL ON public.saved_stories TO service_role;
ALTER TABLE public.saved_stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_stories_read ON public.saved_stories FOR SELECT TO authenticated USING (profile_id = (select auth.uid()));
CREATE POLICY saved_stories_insert ON public.saved_stories FOR INSERT TO authenticated WITH CHECK (profile_id = (select auth.uid()));
CREATE POLICY saved_stories_delete ON public.saved_stories FOR DELETE TO authenticated USING (profile_id = (select auth.uid()));