CREATE TABLE public.profile_suggestion_dismissals (
 profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 suggested_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 PRIMARY KEY(profile_id, suggested_profile_id),
 CHECK(profile_id <> suggested_profile_id)
);
CREATE INDEX profile_suggestion_dismissals_suggested_idx ON public.profile_suggestion_dismissals(suggested_profile_id);
GRANT SELECT, INSERT, DELETE ON public.profile_suggestion_dismissals TO authenticated;
GRANT ALL ON public.profile_suggestion_dismissals TO service_role;
ALTER TABLE public.profile_suggestion_dismissals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own dismissed suggestions" ON public.profile_suggestion_dismissals FOR SELECT TO authenticated USING (profile_id = (select auth.uid()));
CREATE POLICY "Dismiss own suggestions" ON public.profile_suggestion_dismissals FOR INSERT TO authenticated WITH CHECK (profile_id = (select auth.uid()));
CREATE POLICY "Restore own suggestions" ON public.profile_suggestion_dismissals FOR DELETE TO authenticated USING (profile_id = (select auth.uid()));