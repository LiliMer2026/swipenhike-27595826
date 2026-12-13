import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Images } from 'lucide-react';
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
type Tile = { kind: 'photo'; photo: (typeof meetupImages)[number] } | { kind: 'story'; story: Meetup; index: number };
function Albums() {
  const { user } = useRitmoSession();
  const [photo, setPhoto] = useState<(typeof meetupImages)[number] | null>(null);
  const [story, setStory] = useState<number | null>(null);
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
  meetupImages.forEach((item, index) => {
    if (index % 2 === 0 && stories[next]) { tiles.push({ kind: 'story', story: stories[next] as Meetup, index: next }); next += 1; }
    tiles.push({ kind: 'photo', photo: item });
  });
  stories.slice(next).forEach((item, offset) => tiles.push({ kind: 'story', story: item, index: next + offset }));
  return <main className="page-content album-page"><div className="eyebrow">CAMINOS QUE SE QUEDAN CONTIGO</div><div className="album-heading"><h1>Álbumes · 2026</h1><Images/></div>
    <p className="album-intro">{stories.length ? `${stories.length} ${stories.length === 1 ? 'story tuyo' : 'stories tuyos'} entre las fotos.` : user ? 'Los stories de las quedadas que organizas o a las que vas aparecerán aquí, en formato alargado, entre las fotos.' : 'Entra para ver aquí los stories de tus quedadas, en formato alargado, entre las fotos.'}</p>
    <div className="album-grid">{tiles.map((tile, index) => tile.kind === 'photo'
      ? <button type="button" key={tile.photo.key} className="album-tile" onClick={() => setPhoto(tile.photo)} aria-label={`Ver foto: ${tile.photo.label}`}><img src={tile.photo.url} alt="" width={400} height={400} loading={index < 6 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'}/></button>
      : <button type="button" key={`story-${tile.story.id}`} className="album-tile album-story" onClick={() => setStory(tile.index)} aria-label={`Ver tu story: ${tile.story.title}`}><StoryCanvas story={tile.story}/><span className="album-story-label"><b>{tile.story.title}</b>{dateLabel(tile.story.starts_at)}</span></button>)}</div>
    <p>Las fotos son de ejemplo: todavía no hay fotografías de quedadas reales.</p>
    {photo && <Dialog open onOpenChange={open => { if (!open) setPhoto(null); }}><DialogContent className="album-dialog"><DialogTitle>{photo.label}</DialogTitle><DialogDescription>Foto de ejemplo</DialogDescription><img className="album-full" src={photo.url} alt={photo.label}/></DialogContent></Dialog>}
    {story !== null && <StoryViewer items={stories} start={story} onClose={() => setStory(null)}/>}
  </main>;
}
