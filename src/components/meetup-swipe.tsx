import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Car, Clock, Footprints, Heart, MapPin, Mountain, RotateCcw, ShieldCheck, Thermometer, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dateLabel, durationLabel, goingLabel, isFull, timeLabel, trekPaceLabel, type Meetup } from '@/lib/meetups';
import { useTemperature } from './meetup-temperature';
import { swipeGesture, type SwipeDecision } from '@/lib/swipe';
import { meetupImage } from '@/lib/meetup-images';

export function MeetupSwipe({ items, onJoin, onDetail, excluded, onPass, onUndo, canUndo }: {
  items: Meetup[]; excluded: string[]; onJoin: (meetup: Meetup) => void;
  onDetail: (meetup: Meetup) => void; onPass: (meetup: Meetup) => void;
  onUndo: () => void; canUndo: boolean;
}) {
  const remaining = items.filter(item => !excluded.includes(item.id));
  const current = remaining[0];
  const [motion, setMotion] = useState<{ id: string; x: number; dragging: boolean } | null>(null);
  const [exit, setExit] = useState<{ id: string; decision: SwipeDecision; distance: number } | null>(null);
  const [cycle, setCycle] = useState(0);
  const drag = motion?.id === current?.id ? motion?.x ?? 0 : 0;
  const dragging = motion?.id === current?.id && Boolean(motion?.dragging);
  const leaving = exit?.id === current?.id ? exit?.decision ?? null : null;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const locked = useRef(false);
  const suppressDetail = useRef(false);
  const pending = useRef<{ meetup: Meetup; decision: SwipeDecision } | null>(null);
  function resetGesture() { gesture.current = null; setMotion(null); }
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);
  useEffect(() => { resetGesture(); setExit(null); pending.current = null; locked.current = false; if (timer.current !== null) clearTimeout(timer.current); }, [current?.id]);
  function finishExit() {
    const action = pending.current;
    if (!action) return;
    pending.current = null;
    if (timer.current !== null) clearTimeout(timer.current);
    if (action.decision === 'pass') onPass(action.meetup);
    else onJoin(action.meetup);
    resetGesture(); setExit(null); setCycle(value => value + 1); locked.current = false;
  }
  function decide(decision: SwipeDecision) {
    if (!current || locked.current) return;
    locked.current = true;
    pending.current = { meetup: current, decision };
    setMotion(previous => previous ? { ...previous, dragging: false } : null);
    setExit({ id: current.id, decision, distance: window.innerWidth + Math.abs(drag) + 560 });
    // The transition owns completion; this covers reduced motion or interrupted CSS.
    timer.current = setTimeout(finishExit, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
  }
  return <div className={`swipe-experience ${leaving ? 'is-leaving' : ''}`}>
    <div className="deck-progress" aria-live="polite"><span>{remaining.length} {remaining.length === 1 ? 'plan por descubrir' : 'planes por descubrir'}</span><span>Madrid y la sierra</span></div>
    <div className="swipe-deck">
      {remaining.slice(1, 3).map((item, index) => <div key={item.id} className={`featured-meetup swipe-card deck-back ${index === 0 ? 'deck-back-next' : 'deck-back-far'}`} aria-hidden="true" inert><MeetupCardFace current={item}/></div>)}
      {current ? <article key={`${current.id}-${cycle}`} className={`featured-meetup swipe-card ${dragging ? 'is-dragging' : ''} ${leaving ? `leaving-${leaving}` : ''}`}
        aria-label={`Plan: ${current.title}`}
        onClick={event => { if (!locked.current && (event.detail === 0 || !suppressDetail.current)) onDetail(current); }}
        style={{ '--drag-x': `${drag}px`, '--drag-angle': `${Math.max(-12, Math.min(12, drag / 28))}deg`, '--exit-x': `${exit?.distance ?? 0}px` } as CSSProperties}
        onTransitionEnd={event => { if (event.target === event.currentTarget && event.propertyName === 'transform' && leaving) finishExit(); }}
        onPointerDown={event => {
          if (locked.current || gesture.current || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
          suppressDetail.current = false;
          gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
          setMotion({ id: current.id, x: drag, dragging: true });
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId || locked.current) return;
          const dx = event.clientX - start.x;
          if (Math.hypot(dx, event.clientY - start.y) > 8) suppressDetail.current = true;
          setMotion({ id: current.id, x: Math.abs(dx) > Math.abs(event.clientY - start.y) ? dx : 0, dragging: true });
        }}
        onPointerUp={event => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId) return;
          const dx = event.clientX - start.x;
          if (Math.hypot(dx, event.clientY - start.y) > 8) suppressDetail.current = true;
          const decision = swipeGesture(dx, event.clientY - start.y, event.currentTarget.clientWidth);
          gesture.current = null;
          if (decision) decide(decision);
          else resetGesture();
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { suppressDetail.current = true; if (!locked.current) resetGesture(); }} onLostPointerCapture={() => { gesture.current = null; if (!locked.current) resetGesture(); }}>
        <MeetupCardFace current={current} drag={drag} leaving={leaving} front/>
        <button type="button" className="swipe-card-detail" aria-label={`Ver detalle de ${current.title}`} disabled={Boolean(leaving)}/>
      </article> : <div className="deck-empty"><Mountain size={40}/><h2>{items.length ? 'Ya has visto todos los planes.' : 'No hay planes con estos filtros.'}</h2>{canUndo && <Button variant="outline" onClick={onUndo}><RotateCcw/>Recuperar último plan</Button>}</div>}
    </div>
    <div className="deck-actions"><Button variant="outline" size="icon" className="deck-pass" title="Pasar plan" aria-label="Pasar plan" disabled={!current || Boolean(leaving)} onClick={() => decide('pass')}><X/></Button><Button size="icon" className="deck-join" title="Quiero unirme" aria-label="Quiero unirme" disabled={!current || Boolean(leaving)} onClick={() => decide('join')}><Heart/></Button></div>
  </div>;
}

function MeetupCardFace({ current, drag = 0, leaving = null, front = false }: { current: Meetup; drag?: number; leaving?: SwipeDecision | null; front?: boolean }) {
  const temperature = useTemperature(current);
  return <>
        <img draggable={false} fetchPriority={front ? "high" : "auto"} width={768} height={1153} src={meetupImage(current).url} alt={meetupImage(current).label}/><div className="card-shade"/>
        <div className="featured-top"><span className="photo-badge">{current.sport === 'running' ? <Footprints/> : <Mountain/>}{current.sport === 'running' ? 'RUNNING' : 'TREKKING'}</span><div className="featured-badges">{current.women_only && <span className="photo-badge women-badge"><ShieldCheck/>Solo mujeres</span>}{current.car_spots > 0 && <span className="photo-badge" title="Plazas de coche"><Car/>{current.car_spots} <span className="sr-only">plazas de coche</span></span>}{current.no_children && <span className="photo-badge">Sin niños</span>}{isFull(current) && <span className="photo-badge full-badge">Completo · lista de espera</span>}</div></div>
        {(drag > 25 || leaving === 'join') && <span className="swipe-stamp stamp-join">ME APUNTO</span>}
        {(drag < -25 || leaving === 'pass') && <span className="swipe-stamp stamp-pass">PASO</span>}
        <div className="featured-content"><span className="featured-date">{dateLabel(current.starts_at)} · {timeLabel(current.starts_at)}{current.sport === 'trekking' && current.trek_pace ? ` · Ritmo ${trekPaceLabel(current.trek_pace).toLowerCase()}` : ''}</span><h2>{current.title}</h2><p><MapPin size={14}/>{current.location}</p>{current.duration_min ? <p><Clock size={14}/>Duración estimada · {durationLabel(current.duration_min)}</p> : null}<p className="featured-facts"><span><Users size={14}/>{goingLabel(current)}</span>{temperature !== null && <span title="Temperatura prevista a la hora de salida"><Thermometer size={14}/>Unos {temperature} °C</span>}</p><div className="featured-stats"><span><b>{current.distance}<small> km</small></b>Distancia</span><span><b>{current.sport === 'trekking' ? current.elevation : current.pace}<small>{current.sport === 'trekking' ? ' m' : ' /km'}</small></b>{current.sport === 'trekking' ? 'Desnivel' : 'Ritmo'}</span><span><b>{current.spots}</b>{isFull(current) ? 'Completo' : 'Plazas libres'}</span></div><div className="featured-footer"><div className="organizer"><span className="avatar">{current.organizer_name.slice(0, 1)}</span><div><b>{current.organizer_name}</b><span>Organiza la quedada</span></div></div></div></div>
  </>;
}
