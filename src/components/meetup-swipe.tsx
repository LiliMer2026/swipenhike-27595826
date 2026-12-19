import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { responsiveImage } from '@/lib/responsive-image';
import { Car, Footprints, Heart, MapPin, Mountain, RotateCcw, ShieldCheck, Thermometer, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dateLabel, goingCount, isFull, paceLabel, timeLabel, type Meetup } from '@/lib/meetups';
import { useTemperature } from './meetup-temperature';
import { swipeAxis, swipeGesture, type SwipeAxis, type SwipeDecision } from '@/lib/swipe';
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
  const gesture = useRef<{ x: number; y: number; id: number; axis: SwipeAxis | null } | null>(null);
  const card = useRef<HTMLElement>(null);
  const exitFrame = useRef<number | null>(null);
  const locked = useRef(false);
  const suppressDetail = useRef(false);
  const pending = useRef<{ meetup: Meetup; decision: SwipeDecision } | null>(null);
  function resetGesture() { gesture.current = null; setMotion(null); }
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); if (exitFrame.current !== null) cancelAnimationFrame(exitFrame.current); }, []);
  useEffect(() => { resetGesture(); setExit(null); pending.current = null; locked.current = false; if (timer.current !== null) clearTimeout(timer.current); if (exitFrame.current !== null) cancelAnimationFrame(exitFrame.current); }, [current?.id]);
  function finishExit() {
    const action = pending.current;
    if (!action) return;
    pending.current = null;
    if (timer.current !== null) clearTimeout(timer.current);
    if (action.decision === 'pass') onPass(action.meetup);
    else onJoin(action.meetup);
    resetGesture(); setExit(null); setCycle(value => value + 1); locked.current = false;
  }
  function decide(decision: SwipeDecision, releaseX = drag) {
    if (!current || locked.current) return;
    locked.current = true;
    pending.current = { meetup: current, decision };
    setMotion({ id: current.id, x: releaseX, dragging: true });
    exitFrame.current = requestAnimationFrame(() => {
      // Resolve the release transform before adding the exit class, even if the last move was batched.
      card.current?.getBoundingClientRect();
      setMotion({ id: current.id, x: releaseX, dragging: false });
      setExit({ id: current.id, decision, distance: window.innerWidth + 240 });
      timer.current = setTimeout(finishExit, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
    });
  }
  const finishTouch = useEffectEvent((dx: number, dy: number, axis: SwipeAxis | null, width: number) => {
    if (!current || locked.current) return;
    const decision = axis === 'horizontal' ? swipeGesture(dx, 0, width) : null;
    if (decision) decide(decision, dx);
    else {
      resetGesture();
      if (Math.hypot(dx, dy) <= 8 && !suppressDetail.current) {
        suppressDetail.current = true;
        onDetail(current);
      }
    }
  });
  useEffect(() => {
    const node = card.current;
    if (!node || !current) return;
    const meetupId = current.id;
    const width = () => node.clientWidth;
    let touch: { id: number; x: number; y: number; axis: SwipeAxis | null } | null = null;
    function start(event: TouchEvent) {
      if (locked.current || event.touches.length !== 1) { touch = null; return; }
      const point = event.touches[0];
      if (!point) return;
      suppressDetail.current = false;
      touch = { id: point.identifier, x: point.clientX, y: point.clientY, axis: null };
    }
    function move(event: TouchEvent) {
      if (!touch || locked.current) return;
      if (event.touches.length !== 1) { touch = null; suppressDetail.current = true; resetGesture(); return; }
      const point = Array.from(event.touches).find(point => point.identifier === touch?.id);
      if (!point) return;
      const dx = point.clientX - touch.x, dy = point.clientY - touch.y;
      if (Math.hypot(dx, dy) > 8) suppressDetail.current = true;
      touch.axis ??= swipeAxis(dx, dy);
      if (touch.axis !== 'horizontal') return;
      // A non-passive touch listener can reserve a sideways gesture on Safari,
      // even when its pointer stream is cancelled. Vertical scroll remains native.
      if (event.cancelable) event.preventDefault();
      setMotion({ id: meetupId, x: dx, dragging: true });
    }
    function end(event: TouchEvent) {
      const active = touch;
      touch = null;
      if (!active) return;
      const point = Array.from(event.changedTouches).find(point => point.identifier === active.id);
      if (!point) return;
      const dx = point.clientX - active.x, dy = point.clientY - active.y;
      if (active.axis === 'horizontal' && event.cancelable) event.preventDefault();
      finishTouch(dx, dy, active.axis ?? swipeAxis(dx, dy), width());
    }
    function cancel() { touch = null; suppressDetail.current = true; if (!locked.current) resetGesture(); }
    node.addEventListener('touchstart', start, { passive: true });
    node.addEventListener('touchmove', move, { passive: false });
    node.addEventListener('touchend', end, { passive: false });
    node.addEventListener('touchcancel', cancel);
    return () => {
      node.removeEventListener('touchstart', start); node.removeEventListener('touchmove', move);
      node.removeEventListener('touchend', end); node.removeEventListener('touchcancel', cancel);
    };
  }, [current?.id, cycle]);
  return <div className={`swipe-experience ${leaving ? 'is-leaving' : ''}`}>
    <div className="discovery-recovery-bar"><Button variant="outline" size="icon" className="discovery-recover" title="Recuperar último plan" aria-label="Recuperar último plan" disabled={!canUndo || Boolean(leaving)} onClick={onUndo}><RotateCcw aria-hidden="true"/></Button></div>
    <div className="swipe-deck">
      {remaining.slice(1, 3).map((item, index) => <div key={item.id} className={`featured-meetup swipe-card deck-back ${index === 0 ? 'deck-back-next' : 'deck-back-far'}`} aria-hidden="true" inert><MeetupCardFace current={item}/></div>)}
      {current ? <article key={`${current.id}-${cycle}`} className={`featured-meetup swipe-card ${dragging ? 'is-dragging' : ''} ${leaving ? `leaving-${leaving}` : ''}`}
        ref={card}
        aria-label={`Plan: ${current.title}`}
        style={{ '--drag-x': `${drag}px`, '--drag-angle': `${Math.max(-12, Math.min(12, drag / 28))}deg`, '--exit-x': `${exit?.distance ?? 0}px` } as CSSProperties}
        onTransitionEnd={event => { if (event.target === event.currentTarget && event.propertyName === 'transform' && leaving) finishExit(); }}
        onPointerDown={event => {
          if (event.pointerType === 'touch') return;
          if (locked.current || gesture.current || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
          suppressDetail.current = false;
          gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId, axis: null };
        }}
        onPointerMove={event => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId || locked.current) return;
          const dx = event.clientX - start.x;
          if (Math.hypot(dx, event.clientY - start.y) > 8) suppressDetail.current = true;
          start.axis ??= swipeAxis(dx, event.clientY - start.y);
          // Vertical gestures belong to the browser, including momentum and toolbar movement.
          // Capture only a horizontal drag; native pan-y cancels the pointer on scroll.
          if (start.axis !== 'horizontal') return;
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
          setMotion({ id: current.id, x: dx, dragging: true });
        }}
        onPointerUp={event => {
          const start = gesture.current;
          if (!start || start.id !== event.pointerId) return;
          const dx = event.clientX - start.x;
          if (Math.hypot(dx, event.clientY - start.y) > 8) suppressDetail.current = true;
          const axis = start.axis ?? swipeAxis(dx, event.clientY - start.y);
          const decision = axis === 'horizontal' ? swipeGesture(dx, 0, event.currentTarget.clientWidth) : null;
          gesture.current = null;
          if (decision) decide(decision, dx);
          else {
            resetGesture();
            if (!suppressDetail.current && !locked.current) {
              suppressDetail.current = true;
              onDetail(current);
            }
          }
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={event => { if (event.pointerType === 'touch') return; suppressDetail.current = true; if (!locked.current) resetGesture(); }} onLostPointerCapture={event => { if (event.pointerType === 'touch' || event.target !== event.currentTarget) return; gesture.current = null; if (!locked.current) resetGesture(); }}>
        <MeetupCardFace current={current} drag={drag} leaving={leaving} front/>
        <button type="button" className="swipe-card-detail" aria-label={`Ver detalle de ${current.title}`} disabled={Boolean(leaving)} onClick={event => { if (!locked.current && (event.detail === 0 || !suppressDetail.current)) onDetail(current); }}/>
      </article> : <div className="deck-empty"><Mountain size={40}/><h2>{items.length ? 'Ya has visto todos los planes.' : 'No hay planes con estos filtros.'}</h2></div>}
    </div>
    <div className="deck-actions"><Button variant="outline" size="icon" className="deck-pass" title="Pasar plan" aria-label="Pasar plan" disabled={!current || Boolean(leaving)} onClick={() => decide('pass')}><X/></Button><Button size="icon" className="deck-join" title="Quiero unirme" aria-label="Quiero unirme" disabled={!current || Boolean(leaving)} onClick={() => decide('join')}><Heart/></Button></div>
  </div>;
}

function DurationStat({ minutes }: { minutes: number | null | undefined }) {
  if (!minutes || minutes <= 0) return <>—</>;
  const h = Math.floor(minutes / 60), m = minutes % 60;
  if (h && m) return <>{h}<small>h</small> {m}<small>m</small></>;
  if (h) return <>{h}<small> h</small></>;
  return <>{m}<small> min</small></>;
}

function MeetupCardFace({ current, drag = 0, leaving = null, front = false }: { current: Meetup; drag?: number; leaving?: SwipeDecision | null; front?: boolean }) {
  const temperature = useTemperature(current);
  const people = goingCount(current);
  return <>
        <img draggable={false} fetchPriority={front ? "high" : "auto"} width={768} height={1153} {...responsiveImage(meetupImage(current).url, 'card')} alt={meetupImage(current).label}/><div className="card-shade"/>
        <div className="featured-top"><span className="photo-badge">{current.sport === 'running' ? <Footprints/> : <Mountain/>}{current.sport === 'running' ? 'RUNNING' : 'TREKKING'}</span><div className="featured-badges"><div className="featured-counts"><span className="photo-badge" title={people === 1 ? '1 persona apuntada' : `${people} personas apuntadas`}><Users/>{people} <span className="sr-only">{people === 1 ? 'persona apuntada' : 'personas apuntadas'}</span></span>{current.car_spots > 0 && <span className="photo-badge" title="Plazas de coche"><Car/>{current.car_spots} <span className="sr-only">plazas de coche</span></span>}</div>{isFull(current) && <span className="photo-badge full-badge">Completo · lista de espera</span>}</div>{(current.women_only || current.no_children) && <div className="featured-restrictions">{current.women_only && <span className="photo-badge women-badge"><ShieldCheck/>Solo mujeres</span>}{current.no_children && <span className="photo-badge">Sin niños</span>}</div>}</div>
        {(drag > 25 || leaving === 'join') && <span className="swipe-stamp stamp-join">ME APUNTO</span>}
        {(drag < -25 || leaving === 'pass') && <span className="swipe-stamp stamp-pass">PASO</span>}
        <div className="featured-content"><span className="featured-date">{dateLabel(current.starts_at)} · {timeLabel(current.starts_at)}</span><h2>{current.title}</h2><p><MapPin size={14}/>{current.location}</p>{temperature !== null && <p className="featured-facts"><span title="Temperatura prevista a la hora de salida"><Thermometer size={14}/>Unos {temperature} °C</span></p>}<div className="featured-stats"><span><b>{current.distance}<small> km</small></b>Distancia</span><span><b>{current.sport === 'trekking' ? current.elevation : paceLabel(current.pace)}<small>{current.sport === 'trekking' ? ' m' : ' /km'}</small></b>{current.sport === 'trekking' ? 'Desnivel' : 'Ritmo'}</span><span><b><DurationStat minutes={current.duration_min}/></b>Tiempo</span></div></div>
  </>;
}
