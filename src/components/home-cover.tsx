import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useHydrated, useLocation } from '@tanstack/react-router';
import { ChevronUp } from 'lucide-react';
import { coverSwipe } from '@/lib/swipe';
import mountain from '@/assets/montana-onboarding.asset.json';
import lake from '@/assets/lago-montana.asset.json';
import runners from '@/assets/running-grupo.asset.json';
import trail from '@/assets/sendero-cresta.asset.json';
import forest from '@/assets/album-pine.asset.json';
import hiking from '@/assets/caminata-montana.asset.json';
import peaks from '@/assets/paisaje-cumbres.asset.json';
import running from '@/assets/running.asset.json';
import lagoon from '@/assets/laguna-roca.asset.json';

const coverPhotos = [lake, runners, trail, forest, mountain, hiking, peaks, running, lagoon];

type Phase = 'idle' | 'leaving' | 'done';

/** Immersive entrance to Discover: a full-screen cover; swiping up folds the cover directly into the fixed header. Shown once per app load. */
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
  function skip() {
    if (phase !== 'idle') return;
    setPull(0);
    setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'leaving');
  }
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
    if (go) skip();
  }
  return <section ref={cover} tabIndex={-1} data-ready={hydrated} className={`home-cover is-${phase}`} role="dialog" aria-modal="true" aria-label="Portada de Swipe & Hike" style={{ '--pull': `${pull}px` } as CSSProperties}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={release} onLostPointerCapture={event => { if (event.target === event.currentTarget) release(); }}
    onWheel={event => { if (event.deltaY > 20) skip(); }}
    onKeyDown={event => { if (event.key === 'Escape' || (event.key === 'Enter' && event.target === event.currentTarget)) skip(); else if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'PageDown') skip(); }}
    onAnimationEnd={event => { if (event.target === event.currentTarget) setPhase('done'); }}>
    <img className="home-cover-photo" src={mountain.url} alt="" fetchPriority="high" width={1104} height={1472} draggable={false}/>
    <div className="home-cover-wash"/>
    <span className="home-cover-logo">swipe<span className="brand-amp">&amp;</span>hike<span className="brand-dot">.</span></span>
    <div className="home-cover-copy"><span>MADRID · SIERRA DE MADRID</span><p>Tu gente. <em>Tu próximo camino.</em></p>
      <div className="home-cover-description">Encuentra personas con tu ritmo para correr o descubrir nuevos caminos. Elige una quedada y comparte la experiencia.</div>
      <div className="home-cover-mosaic" aria-hidden="true">{coverPhotos.map((photo, index) => <img key={photo.asset_id} className={index === 4 ? 'is-center' : ''} src={photo.url} alt="" width={160} height={160} draggable={false} decoding="async" style={{ '--tile-x': `${(1 - index % 3) * 104}%`, '--tile-y': `${(1 - Math.floor(index / 3)) * 104}%`, '--tile-delay': `${Math.abs(4 - index) * 35}ms` } as CSSProperties}/>)}</div>
      <ol className="home-cover-steps"><li><b>01 · Descubre</b><span>Desliza a la derecha si te apuntas; a la izquierda, si prefieres otro plan.</span></li><li><b>02 · Únete</b><span>Abre el detalle y envía tu solicitud. Quien organiza confirma tu plaza.</span></li><li><b>03 · Comparte</b><span>Después de la quedada, añade tus fotos y publica tu story.</span></li></ol>
    </div>
    {phase === 'idle' && <button ref={enter} type="button" className="home-cover-enter" onClick={skip}><ChevronUp/>Desliza hacia arriba</button>}
  </section>;
}
