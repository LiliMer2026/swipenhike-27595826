import { useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { dateLabel, timeLabel, type Meetup } from '@/lib/meetups';
import { storyPresentation } from '@/lib/story-presentation';

export function MeetupStories({ items, onDetail }: { items: Meetup[]; onDetail: (item: Meetup) => void }) {
  const [active, setActive] = useState<number | null>(null);
  const story = active === null ? undefined : items[active];
  const presentation = story ? storyPresentation(story) : null;
  if (!items.length) return null;
  return <><div className="story-strip" aria-label="Stories de planes">{items.slice(0, 8).map((item, index) => <Button variant="ghost" className="story-trigger" key={item.id} onClick={() => setActive(index)} aria-label={`Ver story: ${item.title}`}><span className="story-ring"><img src={storyPresentation(item).image} alt=""/></span><span>{item.title}</span></Button>)}</div>
    {story && presentation && <Dialog open onOpenChange={open => { if (!open) setActive(null); }}><DialogContent key={story.id} className="story-dialog"><DialogTitle className="sr-only">{story.title}</DialogTitle><DialogDescription className="sr-only">Story del plan · {dateLabel(story.starts_at)}</DialogDescription><img className="story-photo" src={presentation.image} alt={presentation.alt}/><div className="story-shade"/><div className="story-progress">{items.map((item, index) => <span key={item.id} className={active !== null && index <= active ? 'story-seen' : ''}/>)}</div><div className="story-heading"><span>SWIPE & HIKE</span><h2>{story.title}</h2>{story.demo && <span>PLAN DE EJEMPLO</span>}</div><div className="story-route" aria-hidden="true"><Flag/><svg viewBox="0 0 240 440" fill="none"><path data-testid="story-path" d={presentation.path}/></svg><span>START</span></div><div className="story-caption"><div><span>{story.location}</span><b>{story.distance} KM · {story.sport === 'running' ? 'RUNNING' : 'TREKKING'}</b><span>{story.sport === 'running' ? `Ritmo ${story.pace} min/km` : `Desnivel ${story.elevation} m`}</span></div><div><span>{dateLabel(story.starts_at)}</span><b>{timeLabel(story.starts_at)} HRS</b></div></div><div className="story-bottom"><span>Trazado ilustrativo</span><Button variant="hero" onClick={() => { setActive(null); onDetail(story); }}>Ver plan <ArrowUpRight/></Button></div><Button className="story-prev" variant="ghost" size="icon" aria-label="Story anterior" disabled={active === 0} onClick={() => setActive(index => Math.max(0, (index ?? 0) - 1))}><ChevronLeft/></Button><Button className="story-next" variant="ghost" size="icon" aria-label="Siguiente story" disabled={active === items.length - 1} onClick={() => setActive(index => Math.min(items.length - 1, (index ?? 0) + 1))}><ChevronRight/></Button></DialogContent></Dialog>}
  </>;
}