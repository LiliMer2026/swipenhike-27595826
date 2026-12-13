import { createFileRoute } from '@tanstack/react-router';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';

// Serves the cover a plan's organizer uploaded. It reads as an anonymous visitor, so only plans that are
// already publicly visible resolve; hidden plans and unrelated files return 404.
export const Route = createFileRoute('/api/public/meetup-image/$id')({
  server: { handlers: { GET: async ({ params }) => {
    const id = z.uuid().safeParse(params.id);
    const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!id.success || !url || !key) return new Response('Not found', { status: 404 });
    const client = createClient<Database>(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key); return fetch(input, { ...init, headers });
    } } });
    const { data: plan } = await client.from('meetups').select('image_path').eq('id', id.data).maybeSingle();
    if (!plan?.image_path) return new Response('Not found', { status: 404 });
    const { data: file } = await client.storage.from('meetup-images').download(plan.image_path);
    if (!file) return new Response('Not found', { status: 404 });
    return new Response(file.stream(), { headers: { 'Content-Type': file.type || 'image/jpeg', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
  } } },
});
