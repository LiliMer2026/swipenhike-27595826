DROP POLICY IF EXISTS meetup_images_read_plan ON storage.objects;
DROP POLICY IF EXISTS memories_storage_read_published_story ON storage.objects;
COMMENT ON POLICY meetup_images_read_own ON storage.objects IS 'Direct cover reads are owner-only. Public cover handler authorizes the visible meetup and exact organizer path before downloading.';
COMMENT ON POLICY memories_storage_read ON storage.objects IS 'Direct memory reads are owner-only. Public story handler authorizes an explicitly published story and exact author/meetup path before downloading.';