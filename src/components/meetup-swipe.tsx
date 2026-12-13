import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Car, Clock, Footprints, Heart, MapPin, Mountain, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dateLabel, durationLabel, isFull, timeLabel, trekPaceLabel, type Meetup } from '@/lib/meetups';
import { swipeGesture, type SwipeDecision } from '@/lib/swipe';
import { meetupImage } from '@/lib/meetup-images';

export function MeetupSwipe({ items, onJoin, onDetail, excluded, onPass, onUndo, canUndo }: {
  items: Meetup[]; excluded: string[]; onJoin: (meetup: Meetup) => void;
  onDetail: (meetup: Meetup) => void; onPass: (meetup: Meetup) => void;
  onUndo: () => void; canUndo: boolean;
}) {
  const remaining = items.filter(item => !excluded.includes(item.id));
  const current = remaining[0];
  const [drag, setDrag] = useState(0);
  const [leaving, setLeaving] = useState<SwipeDecision | null>(null);
  const [dragging, setDragging] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const locked = useRef(false);
  function resetGesture() { gesture.current = null; setDrag(0); setDragging(false); }
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);
  useEffect(() => { resetGesture(); setLeaving(null); locked.current = false; if (timer.current !== null) clearTimeout(timer.current); }, [current?.id]);
  function decide(decision: SwipeDecision) {
    if (!current || locked.current) return;
    locked.current = true;
    setLeaving(decision);
    timer.current = setTimeout(() => {
      if (decision === 'pass') onPass(current);
      else onJoin(current);
      setDrag(0); setLeaving(null); locked.current = false;
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
  }
  return <div className="swipe-experience">
    <div className="deck-progress" aria-live="polite"><span>{remaining.length} {remaining.length === 1 ? 'plan por descubrir' : 'planes por descubrir'}</span><span>Madrid y la sierra</span></div>
    <div className="swipe-deck">
      {remaining.slice(1, 3).reverse().map((item, index) => <div key={item.id} className={`deck-back deck-back-${index}`} aria-hidden="true"><img src={meetupImage(item).url} alt=""/></div>)}
      {current ? <article className={`featured-meetup swipe-card ${dragging ? 'is-dragging' : ''} ${leaving ? `leaving-${leaving}` : ''}`}
        aria-label={`Plan: ${current.title}`}
        style={{ '--drag-x': `${drag}px`, '--drag-angle': `${drag / 22}deg` } as CSSProperties}
        onPointerDown={event => {
          if (locked.current || gesture.current || !event.isPrimary || (event.target instanceof Element && event.target.closest('button')) || (event.pointerType === 'mouse' && event.button !== 0)) return;
          gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId || locked.current) return;
          const dx = event.clientX - start.x;
          setDrag(Math.abs(dx) > Math.abs(event.clientY - start.y) ? dx : 0);
        }}
        onPointerUp={event => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId) return;
          const dx = event.clientX - start.x;
          const decision = swipeGesture(dx, event.clientY - start.y, event.currentTarget.clientWidth);
          resetGesture();
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          if (decision) decide(decision);
        }}
        onPointerCancel={resetGesture} onLostPointerCapture={resetGesture}>
        <img draggable={false} fetchPriority="high" width={768} height={1153} src={meetupImage(current).url} alt={meetupImage(current).label}/><div className="card-shade"/>
        <div className="featured-top"><span className="photo-badge">{current.sport === 'running' ? <Footprints/> : <Mountain/>}{current.sport === 'running' ? 'RUNNING' : 'TREKKING'}</span><div className="featured-badges">{current.women_only && <span className="photo-badge women-badge"><ShieldCheck/>Solo mujeres</span>}{current.car_spots > 0 && <span className="photo-badge" title="Plazas de coche"><Car/>{current.car_spots} <span className="sr-only">plazas de coche</span></span>}{isFull(current) && <span className="photo-badge full-badge">Completo · lista de espera</span>}{current.demo && <span className="photo-badge">Ejemplo</span>}</div></div>
        {(drag > 25 || leaving === 'join') && <span className="swipe-stamp stamp-join">ME APUNTO</span>}
        {(drag < -25 || leaving === 'pass') && <span className="swipe-stamp stamp-pass">PASO</span>}
        <div className="featured-content"><span className="featured-date">{dateLabel(current.starts_at)} · {timeLabel(current.starts_at)}{current.sport === 'trekking' && current.trek_pace ? ` · Ritmo ${trekPaceLabel(current.trek_pace).toLowerCase()}` : ''}</span><h2>{current.title}</h2><p><MapPin size={14}/>{current.location}</p>{current.duration_min ? <p><Clock size={14}/>Duración estimada · {durationLabel(current.duration_min)}</p> : null}<div className="featured-stats"><span><b>{current.distance}<small> km</small></b>Distancia</span><span><b>{current.sport === 'trekking' ? current.elevation : current.pace}<small>{current.sport === 'trekking' ? ' m' : ' /km'}</small></b>{current.sport === 'trekking' ? 'Desnivel' : 'Ritmo'}</span><span><b>{current.spots}</b>{isFull(current) ? 'Completo' : 'Plazas libres'}</span></div><div className="featured-footer"><div className="organizer"><span className="avatar">{current.organizer_name.slice(0, 1)}</span><div><b>{current.organizer_name}</b><span>Organiza la quedada</span></div></div><Button variant="hero" onClick={() => onDetail(current)}>Ver plan <ArrowUpRight/></Button></div></div>
      </article> : <div className="deck-empty"><Mountain size={40}/><h2>{items.length ? 'Ya has visto todos los planes.' : 'No hay planes con estos filtros.'}</h2>{canUndo && <Button variant="outline" onClick={onUndo}><RotateCcw/>Recuperar último plan</Button>}</div>}
    </div>
    <div className="deck-actions"><Button variant="outline" size="icon" className="deck-undo" title="Deshacer último pase" aria-label="Deshacer último pase" disabled={!canUndo || Boolean(leaving)} onClick={onUndo}><RotateCcw/></Button><Button variant="outline" size="icon" className="deck-pass" title="Pasar plan" aria-label="Pasar plan" disabled={!current || Boolean(leaving)} onClick={() => decide('pass')}><X/></Button><Button size="icon" className="deck-join" title="Quiero unirme" aria-label="Quiero unirme" disabled={!current || Boolean(leaving)} onClick={() => decide('join')}><Heart/></Button></div>
  </div>;
}