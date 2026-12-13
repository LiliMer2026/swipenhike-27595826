import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { publicClient } from '@/lib/public-client.server';

export const Route = createFileRoute('/api/public/story-image/$id')({
  server: { handlers: { GET: async ({ params }) => {
    const id = z.uuid().safeParse(params.id);
    if (!id.success) return new Response('Not found', { status: 404 });
    const client = publicClient();
    const { data: story } = await client.from('published_stories').select('photo_path').eq('id', id.data).maybeSingle();
    if (!story) return new Response('Not found', { status: 404 });
    const { data: photo } = await client.storage.from('meetup-memories').download(story.photo_path);
    if (!photo) return new Response('Not found', { status: 404 });
    return new Response(photo.stream(), { headers: { 'Content-Type': photo.type || 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } } },
});