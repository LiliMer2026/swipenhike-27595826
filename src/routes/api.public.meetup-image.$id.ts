import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { publicClient } from '@/lib/public-client.server';
import { ownsProfilePhoto } from '@/lib/profile-photos';

// Serves the cover a plan's organizer uploaded. It reads as an anonymous visitor, so only plans that are
// already publicly visible resolve; only then may the server download the exact owner's file.
export const Route = createFileRoute('/api/public/meetup-image/$id')({
  server: { handlers: { GET: async ({ params }) => {
    const id = z.uuid().safeParse(params.id);
    if (!id.success) return new Response('Not found', { status: 404 });
    const client = publicClient();
    const { data: plan } = await client.from('meetups').select('image_path,organizer_id').eq('id', id.data).maybeSingle();
    if (!plan?.image_path || !plan.organizer_id || !ownsProfilePhoto(plan.image_path, plan.organizer_id)) return new Response('Not found', { status: 404 });
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: file } = await supabaseAdmin.storage.from('meetup-images').download(plan.image_path);
    if (!file) return new Response('Not found', { status: 404 });
    return new Response(file.stream(), { headers: { 'Content-Type': file.type || 'image/jpeg', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } } },
});
