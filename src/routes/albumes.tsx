import { AuthLink } from '@/components/auth-link';
import { responsiveImage } from '@/lib/responsive-image';
import { useServerFn } from '@tanstack/react-start';
import { listMemories } from '@/lib/meetup-memories.functions';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Images, Plus, Users } from 'lucide-react';
import { CommunityProfiles } from '@/components/community-profiles';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StoryCanvas, StoryViewer } from '@/components/meetup-stories';
import { useRitmoSession } from '@/components/ritmo-session';
import { MemoriesPanel } from '@/components/meetup-memories';
import { canAddMemory, personalAlbumMemories } from '@/lib/meetup-memories';
import { supabase } from '@/integrations/supabase/client';
import { meetupImage, meetupImages } from '@/lib/meetup-images';
import { dateLabel, ownStories, type Meetup } from '@/lib/meetups';
import { pageMeta } from '@/lib/page-meta';

export const Route = createFileRoute('/albumes')({
  head: () => pageMeta('Troopers', 'Gente de tu ritmo para invitar a tus rutas y las fotos de vuestros caminos compartidos en troop.'),
  component: Albums,
});
type AlbumPhoto = { key: string; label: string; url: string };
type Tile = { kind: 'photo'; photo: AlbumPhoto } | { kind: 'story'; story: Meetup; index: number };
function Albums() {
  const { user } = useRitmoSession();
  const [photo, setPhoto] = useState<AlbumPhoto | null>(null);
  const [story, setStory] = useState<number | null>(null);
  const [creating, setCreating] = useState<'photos' | 'story' | null>(null);
  const [memoryPlan, setMemoryPlan] = useState<Meetup | null>(null);
  const fetchMemories = useServerFn(listMemories);
  const { data: memories = [], isError: memoriesError } = useQuery({ queryKey: ['memories', user?.id, 'album'], enabled: Boolean(user), queryFn: () => fetchMemories({ data: {} }), staleTime: 300000 });
  const { data, isPending: plansPending, isError: plansError, refetch: retryPlans } = useQuery({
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
  const completedPlans = (data ?? []).filter(plan => canAddMemory(plan.status, true, false));
  const personalMemories = personalAlbumMemories(memories, completedPlans.map(plan => plan.id), user?.id);
  const photos: AlbumPhoto[] = [...personalMemories.map((item, index) => ({ key: item.id, url: item.url, label: `Tu foto ${index + 1}` })), ...(user ? meetupImages.slice(0, 12) : [])];
  const imageOverrides = Object.fromEntries(personalMemories.filter(item => item.is_story).map(item => [item.meetup_id, item.url]));
  const stories = completedPlans.filter(plan => Boolean(imageOverrides[plan.id]) || plan.demo);
  const openCreation = (kind: 'photos' | 'story') => { setMemoryPlan(null); setCreating(kind); };
  // One tall story after every two square photos, so both formats share the grid.
  const tiles: Tile[] = [];
  let next = 0;
  photos.forEach((item, index) => {
    if (index % 2 === 0 && stories[next]) { tiles.push({ kind: 'story', story: stories[next] as Meetup, index: next }); next += 1; }
    tiles.push({ kind: 'photo', photo: item });
  });
  stories.slice(next).forEach((item, offset) => tiles.push({ kind: 'story', story: item, index: next + offset }));
  return <main className="page-content album-page"><div className="eyebrow">TU GENTE, TUS CAMINOS</div><div className="album-heading"><h1>Troopers.</h1><Users/></div>
    <CommunityProfiles/>
    {user && <><h2 className="community-photos-title">Fotos con tus troopers</h2>
    <p className="album-intro">{stories.length ? `${stories.length} ${stories.length === 1 ? 'story tuyo' : 'stories tuyos'} entre las fotos.` : user ? 'Tus fotos y stories de las quedadas realizadas aparecerán aquí.' : 'Entra para ver aquí los stories de tus quedadas, en formato alargado, entre las fotos.'}</p>
    <div className="album-create-actions"><Button onClick={() => openCreation('photos')}><Plus/>Añadir fotos</Button><Button variant="outline" onClick={() => openCreation('story')}><Images/>Crear story</Button></div>
    <div className="album-grid">{tiles.map((tile, index) => tile.kind === 'photo'
      ? <button type="button" key={tile.photo.key} className="album-tile" onClick={() => setPhoto(tile.photo)} aria-label={`Ver foto: ${tile.photo.label}`}><img {...responsiveImage(tile.photo.url, 'tile')} alt="" width={400} height={400} loading={index < 6 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'}/></button>
      : <button type="button" key={`story-${tile.story.id}`} className="album-tile album-story" onClick={() => setStory(tile.index)} aria-label={`Ver tu story: ${tile.story.title}`}><StoryCanvas story={tile.story} {...(imageOverrides[tile.story.id] ? { image: imageOverrides[tile.story.id] } : {})}/><span className="album-story-label"><b>{tile.story.title}</b>{dateLabel(tile.story.starts_at)}</span></button>)}</div>
    {memoriesError && <p role="alert">No pudimos cargar tus fotos personales.</p>}<p>{memories.length ? 'Tus fotos son privadas. Solo los stories que publiques se comparten en la app.' : 'Añade tus fotos y crea un story de tus quedadas realizadas desde aquí o desde «Qué tal la quedada».'}</p></>}
    <Dialog open={creating !== null} onOpenChange={open => { if (!open) { setCreating(null); setMemoryPlan(null); } }}><DialogContent className="experience-dialog"><DialogTitle>{creating === 'story' ? 'Crear story' : 'Añadir fotos'}</DialogTitle><DialogDescription>{memoryPlan ? memoryPlan.title : 'Elige una quedada realizada para añadir tus fotos y crear un story con los datos de la ruta.'}</DialogDescription>
      {!user ? <><p>Entra para guardar tus recuerdos en tu álbum personal.</p><Button asChild><AuthLink>Entrar para añadir recuerdos <ArrowUpRight/></AuthLink></Button></>
        : memoryPlan ? <><Button variant="outline" size="sm" onClick={() => setMemoryPlan(null)}><ChevronLeft/>Cambiar quedada</Button><MemoriesPanel key={memoryPlan.id} meetup={memoryPlan}/></>
        : plansPending ? <p>Cargando tus quedadas…</p>
        : plansError ? <><p role="alert">No pudimos cargar tus quedadas.</p><Button variant="outline" onClick={() => void retryPlans()}>Volver a intentar</Button></>
        : completedPlans.length ? <div className="album-plan-choices">{completedPlans.map(plan => <button type="button" key={plan.id} onClick={() => setMemoryPlan(plan)} aria-label={`Elegir quedada: ${plan.title}`}><img {...responsiveImage(meetupImage(plan).url, 'thumb')} alt="" width={64} height={80}/><span><b>{plan.title}</b><small>{dateLabel(plan.starts_at)} · {plan.sport === 'running' ? 'Running' : 'Trekking'}</small></span><ArrowUpRight aria-hidden="true"/></button>)}</div>
        : <><p>Podrás añadir fotos cuando una quedada que organizaste o a la que te aceptaron esté marcada como realizada.</p><Button asChild variant="outline"><Link to="/mis-planes">Ver mis planes <ArrowUpRight/></Link></Button></>}
    </DialogContent></Dialog>
    {photo && <PhotoCarousel photos={photos} start={photos.findIndex(item => item.key === photo.key)} onClose={() => setPhoto(null)}/>}
    {story !== null && <StoryViewer imageOverrides={imageOverrides} items={stories} start={story} onClose={() => setStory(null)}/>}
  </main>;
}

/** Opened photo as a carousel: swipe (native scroll snap), arrows or keyboard move between the album photos. */
function PhotoCarousel({ start, onClose, photos }: { start: number; onClose: () => void; photos: AlbumPhoto[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(Math.max(0, start));
  const go = (index: number, smooth = true) => {
    const node = track.current; if (!node) return;
    node.scrollTo({ left: index * node.clientWidth, behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  };
  const current = photos[active] ?? photos[0];
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="album-dialog" onOpenAutoFocus={() => go(Math.max(0, start), false)}
    onKeyDown={event => { if (event.key === 'ArrowRight') go(Math.min(photos.length - 1, active + 1)); if (event.key === 'ArrowLeft') go(Math.max(0, active - 1)); }}>
    <DialogTitle>{current?.label ?? 'Tu foto'}</DialogTitle><DialogDescription>Foto · {active + 1} de {photos.length}</DialogDescription>
    <div className="album-carousel">
      <div ref={track} className="album-track" role="group" aria-roledescription="carrusel" aria-label="Fotos del álbum" onScroll={event => { const node = event.currentTarget; if (node.clientWidth) setActive(Math.round(node.scrollLeft / node.clientWidth)); }}>
        {photos.map((item, index) => <div key={item.key} className="album-slide" aria-hidden={index !== active}><img {...responsiveImage(item.url, 'wide')} alt={item.label} loading={Math.abs(index - start) < 2 ? 'eager' : 'lazy'}/></div>)}
      </div>
      <Button type="button" variant="ghost" size="icon" className="album-arrow album-arrow-prev" aria-label="Foto anterior" disabled={active === 0} onClick={() => go(active - 1)}><ChevronLeft/></Button>
      <Button type="button" variant="ghost" size="icon" className="album-arrow album-arrow-next" aria-label="Foto siguiente" disabled={active === photos.length - 1} onClick={() => go(active + 1)}><ChevronRight/></Button>
    </div>
    <div className="album-dots" aria-hidden="true">{photos.map((item, index) => <i key={item.key} className={index === active ? 'is-active' : ''}/>)}</div>
  </DialogContent></Dialog>;
}
