import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { canPublishMemory, ownsMemoryPath } from './meetup-memories';

export const listMemories = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ meetupId: z.uuid().optional() }))
  .handler(async ({ data, context }) => {
    let query = context.supabase.from('meetup_memories').select('*').eq('profile_id', context.userId).order('created_at', { ascending: false }).limit(200);
    if (data.meetupId) query = query.eq('meetup_id', data.meetupId);
    const { data: photos, error } = await query;
    if (error) throw new Error('No pudimos cargar tus fotos.');
    if (!photos.length) return [];
    const { data: signed, error: urlError } = await context.supabase.storage.from('meetup-memories').createSignedUrls(photos.map(photo => photo.path), 3600);
    if (urlError) throw new Error('No pudimos abrir tus fotos.');
    const { data: published, error: publishedError } = await context.supabase.from('published_stories').select('memory_id').eq('profile_id', context.userId).in('memory_id', photos.map(photo => photo.id));
    if (publishedError) throw new Error('No pudimos comprobar tus stories publicados.');
    const publishedIds = new Set((published ?? []).map(story => story.memory_id));
    return photos.map(photo => ({ ...photo, published: publishedIds.has(photo.id), url: signed?.find(item => item.path === photo.path)?.signedUrl ?? '' }));
  });
export const addMemory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ meetupId: z.uuid(), path: z.string().max(160) }))
  .handler(async ({ data, context }) => {
    if (!ownsMemoryPath(data.path, context.userId, data.meetupId)) throw new Error('La foto no pertenece a tu cuenta y a esta quedada.');
    const folder = `${context.userId}/${data.meetupId}`;
    const name = data.path.split('/')[2] ?? '';
    const { data: files, error: fileError } = await context.supabase.storage.from('meetup-memories').list(folder, { search: name, limit: 100 });
    if (fileError || !files?.some(file => file.name === name)) throw new Error('Primero sube una foto válida.');
    const { data: photo, error } = await context.supabase.from('meetup_memories').insert({ meetup_id: data.meetupId, profile_id: context.userId, path: data.path }).select('id').single();
    if (error) throw new Error('Solo puedes añadir fotos de una quedada realizada que organizaste o a la que te aceptaron.');
    return photo.id;
  });
export const makeMemoryStory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc('set_meetup_memory_story', { p_photo: data.id });
    if (error) throw new Error('No se pudo crear tu story.');
    return true;
  });
export const removeMemory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { data: photo, error: readError } = await context.supabase.from('meetup_memories').select('path').eq('id', data.id).eq('profile_id', context.userId).single();
    if (readError || !photo) throw new Error('No encontramos tu foto.');
    const { error: fileError } = await context.supabase.storage.from('meetup-memories').remove([photo.path]);
    if (fileError) throw new Error('No se pudo eliminar la foto.');
    const { error } = await context.supabase.from('meetup_memories').delete().eq('id', data.id).eq('profile_id', context.userId);
    if (error) throw new Error('No se pudo quitar la foto del álbum.');
    return true;
  });

export const publishMemoryStory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { data: memory } = await context.supabase.from('meetup_memories').select('id,profile_id,meetup_id,path,is_story').eq('id', data.id).eq('profile_id', context.userId).maybeSingle();
    if (!memory || !canPublishMemory(memory, context.userId)) throw new Error('Elige primero una foto tuya para crear el story.');
    const { error } = await context.supabase.from('published_stories').upsert({ memory_id: memory.id, meetup_id: memory.meetup_id, profile_id: context.userId, photo_path: memory.path, published_at: new Date().toISOString() }, { onConflict: 'profile_id,meetup_id' });
    if (error) throw new Error('No pudimos publicar el story. La quedada debe estar realizada.');
    return true;
  });
export const unpublishMemoryStory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid() }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from('published_stories').delete().eq('memory_id', data.id).eq('profile_id', context.userId);
    if (error) throw new Error('No pudimos retirar el story.');
    return true;
  });
