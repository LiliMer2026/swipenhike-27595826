import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Images, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { listMemories, addMemory, makeMemoryStory, removeMemory, publishMemoryStory, unpublishMemoryStory } from '@/lib/meetup-memories.functions';
import { galleryPhotoError,prepareGalleryPhoto,GALLERY_PHOTO_ACCEPT } from '@/lib/photo-upload';
import type { Meetup } from '@/lib/meetups';
import { useRitmoSession } from './ritmo-session';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { StoryViewer } from './meetup-stories';

export function MemoriesPanel({ meetup }: { meetup: Meetup }) {
  const { user } = useRitmoSession();
  const query = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fetchPhotos = useServerFn(listMemories);
  const add = useServerFn(addMemory);
  const make = useServerFn(makeMemoryStory);
  const remove = useServerFn(removeMemory);
  const publish = useServerFn(publishMemoryStory);
  const unpublish = useServerFn(unpublishMemoryStory);
  const { data: photos = [], isPending, isError } = useQuery({ queryKey: ['memories', user?.id, meetup.id], enabled: Boolean(user), queryFn: () => fetchPhotos({ data: { meetupId: meetup.id } }), staleTime: 300000 });
  async function refresh() { await Promise.all([query.invalidateQueries({ queryKey: ['memories'] }), query.invalidateQueries({ queryKey: ['published-stories'] })]); }
  const uploading = useMutation({ mutationFn: async (files: File[]) => {
    if (!user) throw new Error('Entra para añadir tus fotos.');
    for (const file of files) { const error = galleryPhotoError(file); if (error) throw new Error(error); }
    for (const original of files) {
      const file = await prepareGalleryPhoto(original);
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/${meetup.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from('meetup-memories').upload(path, file, { contentType: file.type });
      if (error) throw new Error('No se pudo subir la foto. Comprueba tu conexión e inténtalo de nuevo.');
      try { await add({ data: { meetupId: meetup.id, path } }); }
      catch (error) { await supabase.storage.from('meetup-memories').remove([path]); throw error; }
    }
  }, onSuccess: () => toast.success('Fotos añadidas a tu álbum.'), onError: error => toast.error(error.message), onSettled: refresh });
  const making = useMutation({ mutationFn: make, onSuccess: async (_, variables) => { toast.success('Story creado. Ahora puedes publicarlo en la app.'); await refresh(); setPreview(variables.data.id); }, onError: error => toast.error(error.message) });
  const removing = useMutation({ mutationFn: remove, onSuccess: refresh, onError: error => toast.error(error.message) });
  const publishing = useMutation({ mutationFn: publish, onSuccess: async () => { toast.success('Story publicado en Swipe & Hike.'); await refresh(); }, onError: error => toast.error(error.message) });
  const unpublishing = useMutation({ mutationFn: unpublish, onSuccess: async () => { toast.success('Story retirado. Tu foto sigue en tu álbum privado.'); await refresh(); }, onError: error => toast.error(error.message) });
  const busy = uploading.isPending || making.isPending || removing.isPending || publishing.isPending || unpublishing.isPending;
  const previewPhoto = photos.find(photo => photo.id === preview);
  const publicationButton = (photo: typeof photos[number]) => <Button type="button" size="sm" variant={photo.published ? 'outline' : 'default'} disabled={busy} onClick={() => photo.published ? unpublishing.mutate({ data: { id: photo.id } }) : publishing.mutate({ data: { id: photo.id } })}>{photo.published ? (unpublishing.isPending ? 'Retirando…' : 'Retirar story') : (publishing.isPending ? 'Publicando…' : 'Publicar story')}</Button>;
  const publication = (photo: typeof photos[number]) => <section className="memory-publication"><p>{photo.published ? 'Publicado en Swipe & Hike' : 'Solo tú lo ves. Publícalo para compartirlo en la app.'}</p>{publicationButton(photo)}</section>;
  return <section className="memories-panel" aria-label="Fotos y stories de la quedada">
    <p>Añade tus fotos y elige una para crear el story. Puedes publicarlo en los stories de la app; las demás fotos siguen en tu álbum privado.</p>
    <input ref={input} type="file" className="sr-only" aria-label="Añadir fotos de la quedada" accept={GALLERY_PHOTO_ACCEPT} multiple disabled={busy} onChange={event => { const files = [...(event.target.files ?? [])]; if (files.length) uploading.mutate(files); event.target.value = ''; }}/>
    <Button type="button" className="memory-upload" disabled={busy} onClick={() => input.current?.click()}><Plus/>{uploading.isPending ? 'Subiendo fotos…' : 'Añadir fotos'}</Button>
    <small>Fotos de tu galería · hasta 25 MB por foto. Las preparamos automáticamente.</small>
    {isPending ? <p>Cargando tus fotos…</p> : isError ? <p role="alert">No pudimos cargar tus fotos. Cierra la ventana y vuelve a intentarlo.</p> : !photos.length ? <div className="memory-empty"><Images/><p>Aquí empieza el recuerdo de esta quedada.</p></div> : <div className="memory-grid">{photos.map((photo, index) => <article key={photo.id} data-testid={`memory-${photo.id}`} aria-label={`Foto ${index + 1} de la quedada`}><button type="button" className="memory-photo" aria-label={`Ver foto ${index + 1}`} onClick={() => setPreview(photo.id)}><img src={photo.url} alt={`Foto ${index + 1} de ${meetup.title}`} width={400} height={400}/></button><div className="memory-actions"><Button type="button" size="sm" variant={photo.is_story ? 'default' : 'outline'} disabled={busy} onClick={() => photo.is_story ? setPreview(photo.id) : making.mutate({ data: { id: photo.id } })}>{photo.is_story ? 'Ver story' : 'Crear story'}</Button><Button type="button" variant="ghost" size="icon" aria-label={`Eliminar foto ${index + 1}`} disabled={busy} onClick={() => { if (window.confirm('¿Eliminar esta foto de tu álbum? Si tiene un story, también se quitará.')) removing.mutate({ data: { id: photo.id } }); }}><Trash2/></Button>{(photo.is_story || photo.published) && publicationButton(photo)}</div>{(photo.is_story || photo.published) && <p className="memory-visibility">{photo.published ? 'Publicado en Swipe & Hike' : 'Solo tú lo ves. Publícalo para compartirlo en la app.'}</p>}</article>)}</div>}
    {photos.some(photo => photo.is_story) && <p className="memory-note">Puedes elegir otra foto: sustituirá la imagen de este story sin borrar las demás fotos.</p>}
    {previewPhoto && <StoryViewer items={[meetup]} start={0} imageOverrides={{ [meetup.id]: previewPhoto.url }} onClose={() => setPreview(null)} {...(previewPhoto && (previewPhoto.is_story || previewPhoto.published) ? { footer: publication(previewPhoto) } : {})}/>}
  </section>;
}
export function PlanMemories({ meetup }: { meetup: Meetup }) {
  const [open, setOpen] = useState(false);
  return <><Button variant="outline" size="sm" onClick={() => setOpen(true)}><Images/>Fotos y stories</Button><Dialog open={open} onOpenChange={setOpen}><DialogContent className="experience-dialog"><DialogTitle>Fotos y stories</DialogTitle><DialogDescription>{meetup.title}</DialogDescription>{open && (meetup.status==='realizada'?<MemoriesPanel meetup={meetup}/>:<p className="notice">Para añadir fotos, marca primero la quedada como realizada desde «Más opciones».</p>)}</DialogContent></Dialog></>;
}
