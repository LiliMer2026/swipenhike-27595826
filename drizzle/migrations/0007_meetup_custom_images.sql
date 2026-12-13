ALTER TABLE public.meetups ADD COLUMN image_path text
  CHECK (image_path IS NULL OR (organizer_id IS NOT NULL AND image_path ~ ('^' || organizer_id::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$')));
CREATE INDEX meetups_image_path_idx ON public.meetups (image_path) WHERE image_path IS NOT NULL;

CREATE POLICY meetup_images_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'meetup-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY meetup_images_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'meetup-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY meetup_images_read_own ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'meetup-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
-- A plan's cover is readable by whoever can already read that plan (meetups RLS applies inside the subquery).
CREATE POLICY meetup_images_read_plan ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'meetup-images' AND EXISTS (SELECT 1 FROM public.meetups m WHERE m.image_path = name));