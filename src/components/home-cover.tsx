import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useHydrated, useLocation } from '@tanstack/react-router';
import { ChevronUp } from 'lucide-react';
import { meetupImages } from '@/lib/meetup-images';
import { coverSwipe } from '@/lib/swipe';
import mountain from '@/assets/montana-onboarding.asset.json';

type Phase = 'idle' | 'playing' | 'leaving' | 'done';

/** Immersive entrance to Discover: a full-screen cover; swiping up plays the photo-grid animation and the cover folds into the fixed header. Shown once per app load. */
export function HomeCover() {
  const path = useLocation().pathname;
  const hydrated = useHydrated();
  const cover = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [pull, setPull] = useState(0);
  const drag = useRef<{ id: number; x: number; y: number; captured: boolean } | null>(null);
  const enter = useRef<HTMLButtonElement>(null);
  const open = path === '/' && phase !== 'done';
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    const siblings = [...(cover.current?.parentElement?.children ?? [])].filter((node): node is HTMLElement => node instanceof HTMLElement && node !== cover.current && node.tagName !== 'SCRIPT');
    const inert = siblings.map(node => node.inert);
    siblings.forEach(node => { node.inert = true; });
    cover.current?.focus({ preventScroll: true });
    return () => { root.style.overflow = previous; siblings.forEach((node, index) => { node.inert = inert[index] ?? false; }); };
  }, [open]);
  if (!open) return null;
  // People who prefer reduced motion go straight to the app.
  function play() {
    if (phase !== 'idle') return;
    setPull(0);
    setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'playing');
  }
  function skip() { setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'leaving'); }
  function release() { drag.current = null; setPull(0); }
  function down(event: ReactPointerEvent<HTMLElement>) {
    if (phase !== 'idle' || !event.isPrimary) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, captured: false };
  }
  function move(event: ReactPointerEvent<HTMLElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dy = event.clientY - current.y;
    // Capture only once it is clearly a drag, so a plain tap on the button still clicks.
    if (!current.captured && Math.abs(dy) > 8) { current.captured = true; event.currentTarget.setPointerCapture(event.pointerId); }
    if (current.captured) setPull(Math.min(0, dy));
  }
  function up(event: ReactPointerEvent<HTMLElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const go = coverSwipe(event.clientX - current.x, event.clientY - current.y, event.currentTarget.clientHeight);
    release();
    if (go) play();
  }
  return <section ref={cover} tabIndex={-1} data-ready={hydrated} className={`home-cover is-${phase}`} role="dialog" aria-modal="true" aria-label="Portada de Swipe & Hike" style={{ '--pull': `${pull}px` } as CSSProperties}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={release} onLostPointerCapture={event => { if (event.target === event.currentTarget) release(); }}
    onWheel={event => { if (event.deltaY > 20) play(); }}
    onKeyDown={event => { if (event.key === 'Escape') skip(); else if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'PageDown') play(); }}
    onAnimationEnd={event => { if (event.target === event.currentTarget) setPhase('done'); }}>
    <img className="home-cover-photo" src={mountain.url} alt="" fetchPriority="high" width={1104} height={1472} draggable={false}/>
    <div className="home-cover-wash"/>
    <span className="home-cover-logo">swipe<span className="brand-amp">&amp;</span>hike<span className="brand-dot">.</span></span>
    <div className="home-cover-copy"><span>MADRID · SIERRA DE MADRID</span><p>Tu gente. <em>Tu próximo camino.</em></p></div>
    {phase === 'idle' && <button ref={enter} type="button" className="home-cover-enter" onClick={play}><ChevronUp/>Desliza hacia arriba</button>}
    {phase !== 'idle' && <div className="home-cover-stage" aria-hidden="true">
      <div className="home-cover-grid">{meetupImages.slice(0, 9).map((image, index) => <div key={image.key} style={{ '--i': index, '--dx': `${(1 - index % 3) * 100}%`, '--dy': `${(1 - Math.floor(index / 3)) * 100}%` } as CSSProperties}><img src={image.url} alt=""/><img src={meetupImages[(index + 5) % meetupImages.length]?.url} alt=""/></div>)}</div>
      <img className="home-cover-peak" src={mountain.url} alt="" onAnimationEnd={event => { event.stopPropagation(); setPhase(current => current === 'playing' ? 'leaving' : current); }}/>
    </div>}
    {phase === 'playing' && <button type="button" className="home-cover-skip" onClick={skip}>Saltar</button>}
  </section>;
}
