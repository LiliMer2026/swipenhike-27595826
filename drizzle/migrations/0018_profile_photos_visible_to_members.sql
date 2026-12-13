CREATE POLICY profile_photos_read_current ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'profile-photos' AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.avatar_path = objects.name AND public.profile_visible(p.id)));
CREATE INDEX IF NOT EXISTS profiles_avatar_path_idx ON public.profiles (avatar_path) WHERE avatar_path IS NOT NULL;