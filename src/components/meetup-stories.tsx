import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { dateLabel, timeLabel, trekPaceLabel, type Meetup } from '@/lib/meetups';
import { storyDismissSwipe } from '@/lib/swipe';
import { storyPresentation } from '@/lib/story-presentation';

export function StoryCanvas({ story, image }: { story: Meetup; image?: string }) {
  const presentation = storyPresentation(story);
  return <><img className="story-photo" src={image ?? presentation.image} alt={image ? `Foto propia de ${story.title}` : presentation.alt}/><div className="story-shade"/>
    <div className="story-route" aria-hidden="true"><Flag/><svg viewBox="0 0 240 440" fill="none"><path data-testid="story-path" d={presentation.path}/></svg><span>START</span></div></>;
}

export function StoryViewer({ items, start, onClose, onDetail, imageOverrides = {} }: { items: Meetup[]; start: number; onClose: () => void; onDetail?: (item: Meetup) => void; imageOverrides?: Record<string, string> }) {
  const [active, setActive] = useState(start);
  const [playing, setPlaying] = useState(false);
  const drag = useRef<{ x: number; y: number; at: number; playing: boolean } | null>(null);
  const suppressClick = useRef(false);
  // Decided after mount: people who prefer reduced motion start paused.
  useEffect(() => { setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  const story = items[active];
  if (!story) return null;
  const next = () => { if (active >= items.length - 1) onClose(); else setActive(active + 1); };
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="story-dialog">
    <DialogTitle className="sr-only">{story.title}</DialogTitle><DialogDescription className="sr-only">Story del plan · {dateLabel(story.starts_at)}</DialogDescription>
    <StoryCanvas key={story.id} story={story} {...(imageOverrides[story.id] ? { image: imageOverrides[story.id] } : {})}/>
    <button type="button" className="story-tap" aria-label="Siguiente story" onClick={() => { if (!suppressClick.current) { setPlaying(false); next(); } suppressClick.current = false; }}
      onPointerDown={event => { if (!event.isPrimary) return; drag.current = { x: event.clientX, y: event.clientY, at: Date.now(), playing }; suppressClick.current = false; event.currentTarget.setPointerCapture(event.pointerId); setPlaying(false); }}
      onPointerUp={event => { const current = drag.current; drag.current = null; if (!current) return; const dx = event.clientX-current.x, dy = event.clientY-current.y; suppressClick.current = Math.abs(dx)>12 || Math.abs(dy)>12 || Date.now()-current.at>250; if (storyDismissSwipe(dx,dy)) { onClose(); return; } if (suppressClick.current) setPlaying(current.playing); }}
      onPointerCancel={() => { const current = drag.current; drag.current=null; suppressClick.current=true; if (current) setPlaying(current.playing); }}
      onLostPointerCapture={() => { drag.current=null; }}><ChevronRight aria-hidden="true"/></button>
    <div className="story-progress" data-playing={playing}>{items.map((item, index) => <button type="button" key={item.id} aria-label={`Ir al story ${index + 1}: ${item.title}`} aria-current={index === active} className={index < active ? 'story-seen' : index === active ? 'story-current' : ''} onClick={() => { setPlaying(false); setActive(index); }}><i><span key={index === active ? `run-${active}` : 'idle'} onAnimationEnd={index === active ? next : undefined}/></i></button>)}</div>
    <div className="story-heading"><span>SWIPE & HIKE</span><h2>{story.title}</h2>{story.demo && <span>PLAN DE EJEMPLO</span>}</div>
    <div className="story-caption"><div><span>{story.location}</span><b>{story.distance} KM · {story.sport === 'running' ? 'RUNNING' : 'TREKKING'}</b><span>{story.sport === 'running' ? `Ritmo ${story.pace} min/km` : `Desnivel ${story.elevation} m${story.trek_pace ? ` · Ritmo ${trekPaceLabel(story.trek_pace)}` : ''}`}</span></div><div><span>{dateLabel(story.starts_at)}</span><b>{timeLabel(story.starts_at)} HRS</b></div></div>
    <div className="story-bottom"><span>Trazado ilustrativo · desliza abajo para cerrar</span>{onDetail && <Button variant="hero" onClick={() => { onClose(); onDetail(story); }}>Ver plan <ArrowUpRight/></Button>}</div>
    <Button className="story-prev" variant="ghost" size="icon" aria-label="Story anterior" disabled={active === 0} onClick={() => { setPlaying(false); setActive(Math.max(0, active - 1)); }}><ChevronLeft/></Button>
  </DialogContent></Dialog>;
}

export function MeetupStories({ items, onDetail }: { items: Meetup[]; onDetail: (item: Meetup) => void }) {
  const [active, setActive] = useState<number | null>(null);
  if (!items.length) return null;
  return <><div className="story-strip" aria-label="Stories de planes">{items.map((item, index) => <Button variant="ghost" className="story-trigger" key={item.id} onClick={() => setActive(index)} aria-label={`Ver story: ${item.title}`}><span className="story-ring"><img src={storyPresentation(item).image} alt="" width={76} height={76} loading={index < 6 ? 'eager' : 'lazy'}/></span><span>{item.title}</span></Button>)}</div>
    {active !== null && <StoryViewer items={items} start={active} onClose={() => setActive(null)} onDetail={onDetail}/>}
  </>;
}
