import { Heart, MapPin, RotateCcw, Users, X } from 'lucide-react';
import { responsiveImage } from '@/lib/responsive-image';
import { Button } from './ui/button';
import { dateLabel, goingCount, paceLabel, timeLabel, type Meetup } from '@/lib/meetups';
import { meetupImage } from '@/lib/meetup-images';

export function MeetupList({ items, excluded, onDetail, onJoin, onPass, canUndo, onUndo }: {
  items: Meetup[]; excluded: string[]; onDetail: (plan: Meetup) => void;
  onJoin: (plan: Meetup) => void; onPass: (plan: Meetup) => void;
  canUndo: boolean; onUndo: () => void;
}) {
  const visible = items.filter(plan => !excluded.includes(plan.id));
  return <section className="discovery-list" aria-label="Listado de quedadas">
    {!visible.length && <div className="empty-state"><h2>{items.length ? 'Ya has visto todos los planes.' : 'No hay planes con estos filtros.'}</h2><Button variant="outline" size="icon" className="discovery-list-undo" title="Recuperar último plan" aria-label="Recuperar último plan" disabled={!canUndo} onClick={onUndo}><RotateCcw aria-hidden="true"/></Button></div>}
    {visible.map((plan, index) => <article className="discovery-list-card" key={plan.id} aria-label={`Plan: ${plan.title}`}>
      <button type="button" className="discovery-list-detail" aria-label={`Ver detalle de ${plan.title}`} onClick={() => onDetail(plan)}>
        <img {...responsiveImage(meetupImage(plan).url, 'list')} alt="" width={640} height={360} loading={index ? 'lazy' : 'eager'} fetchPriority={index ? 'auto' : 'high'}/>
        <span className="discovery-list-shade"/>
        <span className="discovery-list-top"><span className="photo-badge">{plan.sport === 'running' ? 'Running' : 'Trekking'}</span><span className="photo-badge"><Users/>{goingCount(plan)}<span className="sr-only"> personas apuntadas</span></span></span>
        <span className="discovery-list-copy"><span>{dateLabel(plan.starts_at)} · {timeLabel(plan.starts_at)}</span><h2>{plan.title}</h2><span className="discovery-list-place"><MapPin size={14}/>{plan.location}</span><span className="discovery-list-facts">{plan.distance} km · {plan.sport === 'running' ? `${paceLabel(plan.pace)} /km` : `${plan.elevation} m de desnivel`}{plan.duration_min ? ` · ${plan.duration_min} min` : ''}</span></span>
      </button>
      <div className="discovery-list-actions"><Button variant="outline" size="icon" className="discovery-list-undo" title="Recuperar último plan" aria-label="Recuperar último plan" disabled={!canUndo} onClick={onUndo}><RotateCcw aria-hidden="true"/></Button><Button variant="outline" aria-label={`Descartar ${plan.title}`} onClick={() => onPass(plan)}><X/>Descartar</Button><Button aria-label={`Quiero unirme a ${plan.title}`} onClick={() => onJoin(plan)}><Heart/>Me apunto</Button></div>
    </article>)}
  </section>;
}