import { useServerFn } from '@tanstack/react-start';
import { listMemories } from '@/lib/meetup-memories.functions';
import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StoryCanvas, StoryViewer } from '@/components/meetup-stories';
import { useRitmoSession } from '@/components/ritmo-session';
import { supabase } from '@/integrations/supabase/client';
import { meetupImages } from '@/lib/meetup-images';
import { dateLabel, ownStories, type Meetup } from '@/lib/meetups';
import { pageMeta } from '@/lib/page-meta';

export const Route = createFileRoute('/albumes')({
  head: () => pageMeta('Álbumes', 'Fotos de caminos compartidos y los stories de tus quedadas en Swipe & Hike.'),
  component: Albums,
});
type AlbumPhoto = { key: string; label: string; url: string };
type Tile = { kind: 'photo'; photo: AlbumPhoto } | { kind: 'story'; story: Meetup; index: number };
function Albums() {
  const { user } = useRitmoSession();
  const [photo, setPhoto] = useState<AlbumPhoto | null>(null);
  const [story, setStory] = useState<number | null>(null);
  const fetchMemories = useServerFn(listMemories);
  const { data: memories = [], isError: memoriesError } = useQuery({ queryKey: ['memories', user?.id, 'album'], enabled: Boolean(user), queryFn: () => fetchMemories({ data: {} }), staleTime: 300000 });
  const photos: AlbumPhoto[] = memories.length ? memories.map((item, index) => ({ key: item.id, url: item.url, label: `Tu foto ${index + 1}` })) : [...meetupImages];
  const imageOverrides = Object.fromEntries(memories.filter(item => item.is_story).map(item => [item.meetup_id, item.url]));
  const { data } = useQuery({
    queryKey: ['my-stories', user?.id], enabled: Boolean(user),
    queryFn: async () => {
      const userId = user?.id ?? '';
      const { data: requests, error } = await supabase.from('requests').select('meetup_id,status').eq('profile_id', userId).limit(200);
      if (error) throw new Error('No pudimos cargar tus stories');
      const joined = requests.filter(row => row.status === 'aceptada').map(row => row.meetup_id);
      const mine = supabase.from('meetups').select('*').neq('status', 'cancelada').order('starts_at', { ascending: false }).limit(60);
      const { data: plans, error: planError } = await (joined.length ? mine.or(`organizer_id.eq.${userId},id.in.(${joined.join(',')})`) : mine.eq('organizer_id', userId));
      if (planError) throw new Error('No pudimos cargar tus stories');
      return ownStories(plans, requests, userId);
    },
  });
  const stories = data ?? [];
  // One tall story after every two square photos, so both formats share the grid.
  const tiles: Tile[] = [];
  let next = 0;
  photos.forEach((item, index) => {
    if (index % 2 === 0 && stories[next]) { tiles.push({ kind: 'story', story: stories[next] as Meetup, index: next }); next += 1; }
    tiles.push({ kind: 'photo', photo: item });
  });
  stories.slice(next).forEach((item, offset) => tiles.push({ kind: 'story', story: item, index: next + offset }));
  return <main className="page-content album-page"><div className="eyebrow">CAMINOS QUE SE QUEDAN CONTIGO</div><div className="album-heading"><h1>Álbumes · 2026</h1><Images/></div>
    <p className="album-intro">{stories.length ? `${stories.length} ${stories.length === 1 ? 'story tuyo' : 'stories tuyos'} entre las fotos.` : user ? 'Los stories de las quedadas que organizas o a las que vas aparecerán aquí, en formato alargado, entre las fotos.' : 'Entra para ver aquí los stories de tus quedadas, en formato alargado, entre las fotos.'}</p>
    <div className="album-grid">{tiles.map((tile, index) => tile.kind === 'photo'
      ? <button type="button" key={tile.photo.key} className="album-tile" onClick={() => setPhoto(tile.photo)} aria-label={`Ver foto: ${tile.photo.label}`}><img src={tile.photo.url} alt="" width={400} height={400} loading={index < 6 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'}/></button>
      : <button type="button" key={`story-${tile.story.id}`} className="album-tile album-story" onClick={() => setStory(tile.index)} aria-label={`Ver tu story: ${tile.story.title}`}><StoryCanvas story={tile.story} {...(imageOverrides[tile.story.id] ? { image: imageOverrides[tile.story.id] } : {})}/><span className="album-story-label"><b>{tile.story.title}</b>{dateLabel(tile.story.starts_at)}</span></button>)}</div>
    {memoriesError && <p role="alert">No pudimos cargar tus fotos personales.</p>}<p>{memories.length ? 'Tus fotos y stories personales. Solo tú puedes ver tus fotos.' : 'Las fotos son de ejemplo. Puedes añadir las tuyas desde «Qué tal la quedada» en tus planes realizados.'}</p>
    {photo && <PhotoCarousel photos={photos} demo={!memories.length} start={photos.findIndex(item => item.key === photo.key)} onClose={() => setPhoto(null)}/>}
    {story !== null && <StoryViewer imageOverrides={imageOverrides} items={stories} start={story} onClose={() => setStory(null)}/>}
  </main>;
}

/** Opened photo as a carousel: swipe (native scroll snap), arrows or keyboard move between the album photos. */
function PhotoCarousel({ start, onClose, photos, demo }: { start: number; onClose: () => void; photos: AlbumPhoto[]; demo: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(Math.max(0, start));
  const go = (index: number, smooth = true) => {
    const node = track.current; if (!node) return;
    node.scrollTo({ left: index * node.clientWidth, behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  };
  const current = photos[active] ?? photos[0];
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="album-dialog" onOpenAutoFocus={() => go(Math.max(0, start), false)}
    onKeyDown={event => { if (event.key === 'ArrowRight') go(Math.min(photos.length - 1, active + 1)); if (event.key === 'ArrowLeft') go(Math.max(0, active - 1)); }}>
    <DialogTitle>{current?.label ?? 'Tu foto'}</DialogTitle><DialogDescription>{demo ? 'Foto de ejemplo' : 'Foto propia'} · {active + 1} de {photos.length}</DialogDescription>
    <div className="album-carousel">
      <div ref={track} className="album-track" role="group" aria-roledescription="carrusel" aria-label="Fotos del álbum" onScroll={event => { const node = event.currentTarget; if (node.clientWidth) setActive(Math.round(node.scrollLeft / node.clientWidth)); }}>
        {photos.map((item, index) => <div key={item.key} className="album-slide" aria-hidden={index !== active}><img src={item.url} alt={item.label} loading={Math.abs(index - start) < 2 ? 'eager' : 'lazy'}/></div>)}
      </div>
      <Button type="button" variant="ghost" size="icon" className="album-arrow album-arrow-prev" aria-label="Foto anterior" disabled={active === 0} onClick={() => go(active - 1)}><ChevronLeft/></Button>
      <Button type="button" variant="ghost" size="icon" className="album-arrow album-arrow-next" aria-label="Foto siguiente" disabled={active === photos.length - 1} onClick={() => go(active + 1)}><ChevronRight/></Button>
    </div>
    <div className="album-dots" aria-hidden="true">{photos.map((item, index) => <i key={item.key} className={index === active ? 'is-active' : ''}/>)}</div>
  </DialogContent></Dialog>;
}
