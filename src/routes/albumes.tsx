import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Bookmark, Images } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StoryCanvas, StoryViewer } from '@/components/meetup-stories';
import { useRitmoSession } from '@/components/ritmo-session';
import { supabase } from '@/integrations/supabase/client';
import { meetupImages } from '@/lib/meetup-images';
import { dateLabel, type Meetup } from '@/lib/meetups';
import { pageMeta } from '@/lib/page-meta';

export const Route = createFileRoute('/albumes')({
  head: () => pageMeta('Álbumes', 'Fotos de caminos compartidos y tus stories guardados en Swipe & Hike.'),
  component: Albums,
});
type Tile = { kind: 'photo'; photo: (typeof meetupImages)[number] } | { kind: 'story'; story: Meetup; index: number };
function Albums() {
  const { user } = useRitmoSession();
  const [photo, setPhoto] = useState<(typeof meetupImages)[number] | null>(null);
  const [story, setStory] = useState<number | null>(null);
  const { data } = useQuery({
    queryKey: ['saved-stories', user?.id, 'plans'], enabled: Boolean(user),
    queryFn: async () => {
      const { data: rows, error } = await supabase.from('saved_stories').select('meetup_id').order('created_at', { ascending: false }).limit(60);
      if (error) throw new Error('No pudimos cargar tus stories');
      if (!rows.length) return [];
      const { data: plans, error: planError } = await supabase.from('meetups').select('*').in('id', rows.map(row => row.meetup_id));
      if (planError) throw new Error('No pudimos cargar tus stories');
      return rows.flatMap(row => plans.find(plan => plan.id === row.meetup_id) ?? []);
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
    <p className="album-intro"><Bookmark size={14}/>{stories.length ? `${stories.length} ${stories.length === 1 ? 'story guardado' : 'stories guardados'} entre las fotos.` : 'Guarda un story con el marcador y aparecerá aquí, en formato alargado, entre las fotos.'}</p>
    <div className="album-grid">{tiles.map((tile, index) => tile.kind === 'photo'
      ? <button type="button" key={tile.photo.key} className="album-tile" onClick={() => setPhoto(tile.photo)} aria-label={`Ver foto: ${tile.photo.label}`}><img src={tile.photo.url} alt="" width={400} height={400} loading={index < 6 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'}/></button>
      : <button type="button" key={`story-${tile.story.id}`} className="album-tile album-story" onClick={() => setStory(tile.index)} aria-label={`Ver story guardado: ${tile.story.title}`}><StoryCanvas story={tile.story}/><span className="album-story-label"><b>{tile.story.title}</b>{dateLabel(tile.story.starts_at)}</span><Bookmark className="album-story-mark" aria-hidden="true"/></button>)}</div>
    <p>Las fotos son de ejemplo: todavía no hay fotografías de quedadas reales.</p>
    {photo && <Dialog open onOpenChange={open => { if (!open) setPhoto(null); }}><DialogContent className="album-dialog"><DialogTitle>{photo.label}</DialogTitle><DialogDescription>Foto de ejemplo</DialogDescription><img className="album-full" src={photo.url} alt={photo.label}/></DialogContent></Dialog>}
    {story !== null && <StoryViewer items={stories} start={story} onClose={() => setStory(null)}/>}
  </main>;
}
