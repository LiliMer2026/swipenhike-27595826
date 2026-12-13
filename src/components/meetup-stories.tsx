import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, Flag, Pause, Play } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { dateLabel, timeLabel, trekPaceLabel, type Meetup } from '@/lib/meetups';
import { storyPresentation } from '@/lib/story-presentation';
import { useRitmoSession } from './ritmo-session';

export function useSavedStories() {
  const { user } = useRitmoSession();
  const client = useQueryClient();
  const userId = user?.id;
  const { data } = useQuery({
    queryKey: ['saved-stories', userId], enabled: Boolean(userId),
    queryFn: async () => {
      const { data: rows, error } = await supabase.from('saved_stories').select('meetup_id').order('created_at', { ascending: false });
      if (error) throw new Error('No pudimos cargar tus stories guardados');
      return rows.map(row => row.meetup_id);
    },
  });
  const saved = data ?? [];
  const toggle = useMutation({
    mutationFn: async (meetupId: string) => {
      if (!userId) throw new Error('Entra para guardar stories en tus álbumes.');
      const removing = saved.includes(meetupId);
      const { error } = removing
        ? await supabase.from('saved_stories').delete().eq('profile_id', userId).eq('meetup_id', meetupId)
        : await supabase.from('saved_stories').insert({ profile_id: userId, meetup_id: meetupId });
      if (error) throw new Error(removing ? 'No se pudo quitar el story.' : 'Completa tu perfil para guardar stories.');
      return !removing;
    },
    onSuccess: async added => { await client.invalidateQueries({ queryKey: ['saved-stories'] }); toast.success(added ? 'Story guardado en tus álbumes.' : 'Story quitado de tus álbumes.'); },
    onError: error => { toast.error(error instanceof Error ? error.message : 'No se pudo guardar.'); },
  });
  return { saved, toggle: (id: string) => toggle.mutate(id), busy: toggle.isPending };
}

export function StoryCanvas({ story }: { story: Meetup }) {
  const presentation = storyPresentation(story);
  return <><img className="story-photo" src={presentation.image} alt={presentation.alt}/><div className="story-shade"/>
    <div className="story-route" aria-hidden="true"><Flag/><svg viewBox="0 0 240 440" fill="none"><path data-testid="story-path" d={presentation.path}/></svg><span>START</span></div></>;
}

export function StoryViewer({ items, start, onClose, onDetail }: { items: Meetup[]; start: number; onClose: () => void; onDetail?: (item: Meetup) => void }) {
  const [active, setActive] = useState(start);
  const [playing, setPlaying] = useState(false);
  const { saved, toggle, busy } = useSavedStories();
  // Decided after mount: people who prefer reduced motion start paused.
  useEffect(() => { setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  const story = items[active];
  if (!story) return null;
  const next = () => { if (active >= items.length - 1) onClose(); else setActive(active + 1); };
  const isSaved = saved.includes(story.id);
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="story-dialog">
    <DialogTitle className="sr-only">{story.title}</DialogTitle><DialogDescription className="sr-only">Story del plan · {dateLabel(story.starts_at)}</DialogDescription>
    <StoryCanvas key={story.id} story={story}/>
    <button type="button" className="story-tap" aria-label="Siguiente story" onClick={next}><ChevronRight aria-hidden="true"/></button>
    <div className="story-progress" data-playing={playing}>{items.map((item, index) => <button type="button" key={item.id} aria-label={`Ir al story ${index + 1}: ${item.title}`} aria-current={index === active} className={index < active ? 'story-seen' : index === active ? 'story-current' : ''} onClick={() => setActive(index)}><i><span key={index === active ? `run-${active}` : 'idle'} onAnimationEnd={index === active ? next : undefined}/></i></button>)}</div>
    <div className="story-heading"><span>SWIPE & HIKE</span><h2>{story.title}</h2>{story.demo && <span>PLAN DE EJEMPLO</span>}</div>
    <div className="story-tools"><Button type="button" variant="ghost" size="icon" onClick={() => setPlaying(value => !value)} aria-label={playing ? 'Pausar stories' : 'Reproducir stories'}>{playing ? <Pause/> : <Play/>}</Button><Button type="button" variant="ghost" size="icon" disabled={busy} onClick={() => toggle(story.id)} aria-label={isSaved ? 'Quitar story de mis álbumes' : 'Guardar story en mis álbumes'}>{isSaved ? <BookmarkCheck/> : <Bookmark/>}</Button></div>
    <div className="story-caption"><div><span>{story.location}</span><b>{story.distance} KM · {story.sport === 'running' ? 'RUNNING' : 'TREKKING'}</b><span>{story.sport === 'running' ? `Ritmo ${story.pace} min/km` : `Desnivel ${story.elevation} m${story.trek_pace ? ` · Ritmo ${trekPaceLabel(story.trek_pace)}` : ''}`}</span></div><div><span>{dateLabel(story.starts_at)}</span><b>{timeLabel(story.starts_at)} HRS</b></div></div>
    <div className="story-bottom"><span>Trazado ilustrativo</span>{onDetail && <Button variant="hero" onClick={() => { onClose(); onDetail(story); }}>Ver plan <ArrowUpRight/></Button>}</div>
    <Button className="story-prev" variant="ghost" size="icon" aria-label="Story anterior" disabled={active === 0} onClick={() => setActive(Math.max(0, active - 1))}><ChevronLeft/></Button>
  </DialogContent></Dialog>;
}

export function MeetupStories({ items, onDetail }: { items: Meetup[]; onDetail: (item: Meetup) => void }) {
  const [active, setActive] = useState<number | null>(null);
  if (!items.length) return null;
  return <><div className="story-strip" aria-label="Stories de planes">{items.map((item, index) => <Button variant="ghost" className="story-trigger" key={item.id} onClick={() => setActive(index)} aria-label={`Ver story: ${item.title}`}><span className="story-ring"><img src={storyPresentation(item).image} alt="" width={76} height={76} loading={index < 6 ? 'eager' : 'lazy'}/></span><span>{item.title}</span></Button>)}</div>
    {active !== null && <StoryViewer items={items} start={active} onClose={() => setActive(null)} onDetail={onDetail}/>}
  </>;
}
