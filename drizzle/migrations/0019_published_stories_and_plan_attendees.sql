CREATE TABLE public.published_stories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 memory_id uuid NOT NULL REFERENCES public.meetup_memories(id) ON DELETE CASCADE,
 meetup_id uuid NOT NULL REFERENCES public.meetups(id) ON DELETE CASCADE,
 profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 photo_path text NOT NULL,
 published_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(profile_id, meetup_id), UNIQUE(memory_id)
);
CREATE INDEX published_stories_meetup_idx ON public.published_stories(meetup_id);
CREATE INDEX published_stories_time_idx ON public.published_stories(published_at DESC);
GRANT SELECT ON public.published_stories TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.published_stories TO authenticated;
GRANT ALL ON public.published_stories TO service_role;
ALTER TABLE public.published_stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY published_stories_read ON public.published_stories FOR SELECT TO anon,authenticated USING (
 public.profile_visible(profile_id) AND EXISTS(SELECT 1 FROM public.meetups m WHERE m.id=meetup_id AND NOT m.hidden AND (m.organizer_id IS NULL OR public.profile_visible(m.organizer_id)))
);
CREATE POLICY published_stories_read_own ON public.published_stories FOR SELECT TO authenticated USING(profile_id=(SELECT auth.uid()));
CREATE POLICY published_stories_insert ON public.published_stories FOR INSERT TO authenticated WITH CHECK (
 profile_id=(SELECT auth.uid()) AND public.can_add_meetup_memory(meetup_id) AND EXISTS(SELECT 1 FROM public.meetup_memories mm WHERE mm.id=memory_id AND mm.profile_id=published_stories.profile_id AND mm.meetup_id=published_stories.meetup_id AND mm.path=photo_path AND mm.is_story)
);
CREATE POLICY published_stories_update ON public.published_stories FOR UPDATE TO authenticated USING(profile_id=(SELECT auth.uid())) WITH CHECK (
 profile_id=(SELECT auth.uid()) AND public.can_add_meetup_memory(meetup_id) AND EXISTS(SELECT 1 FROM public.meetup_memories mm WHERE mm.id=memory_id AND mm.profile_id=published_stories.profile_id AND mm.meetup_id=published_stories.meetup_id AND mm.path=photo_path AND mm.is_story)
);
CREATE POLICY published_stories_delete ON public.published_stories FOR DELETE TO authenticated USING(profile_id=(SELECT auth.uid()));
CREATE POLICY memories_storage_read_published_story ON storage.objects FOR SELECT TO anon,authenticated USING(
 bucket_id='meetup-memories' AND EXISTS(SELECT 1 FROM public.published_stories s WHERE s.photo_path=objects.name)
);
CREATE FUNCTION public.meetup_attendees(p_meetup uuid)
RETURNS TABLE(profile_id uuid,name text,avatar_path text,request_status text,is_organizer boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $fn$
 WITH visible AS (
 SELECT m.id,m.organizer_id FROM public.meetups m WHERE m.id=p_meetup AND auth.uid() IS NOT NULL
 AND ((NOT m.hidden AND (m.organizer_id IS NULL OR public.profile_visible(m.organizer_id))) OR m.organizer_id=auth.uid())
 ), people AS (
 SELECT p.id,p.name,p.avatar_path,'organiza'::text AS request_status,true AS is_organizer FROM visible v JOIN public.profiles p ON p.id=v.organizer_id WHERE public.profile_visible(p.id)
 UNION ALL
 SELECT p.id,p.name,p.avatar_path,'aceptada'::text,false FROM visible v JOIN public.requests r ON r.meetup_id=v.id AND r.status='aceptada' JOIN public.profiles p ON p.id=r.profile_id WHERE p.id IS DISTINCT FROM v.organizer_id AND public.profile_visible(p.id)
 ) SELECT p.id,p.name,p.avatar_path,p.request_status,p.is_organizer FROM people p ORDER BY p.is_organizer DESC,p.name;
$fn$;
REVOKE ALL ON FUNCTION public.meetup_attendees(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.meetup_attendees(uuid) TO authenticated;
