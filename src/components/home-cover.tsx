import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { responsiveImage } from '@/lib/responsive-image';
import { useHydrated, useLocation } from '@tanstack/react-router';
import { ChevronUp } from 'lucide-react';
import { meetupImages } from '@/lib/meetup-images';
import { coverSwipe } from '@/lib/swipe';
import mountain from '@/assets/montana-onboarding.asset.json';

type Phase = 'idle' | 'guide' | 'playing' | 'leaving' | 'done';

const steps = [
  { title: 'Encuentra tu ritmo', text: 'Explora quedadas de running y trekking. Filtra por día, zona y nivel para encontrar tu próximo plan.' },
  { title: 'Desliza y únete', text: 'Desliza a la derecha si te apetece una quedada o a la izquierda para pasar. Tu plaza se confirma cuando quien organiza acepta tu solicitud.' },
  { title: 'Comparte el camino', text: 'Conoce a tu grupo y disfruta de la salida. Después, sube tus fotos, crea un story y valora la experiencia.' },
];

/** Immersive entrance to Discover: a full-screen cover; swiping up plays the photo-grid animation and the cover folds into the fixed header. Shown once per app load. */
export function HomeCover() {
  const location = useLocation();
  const path = location.pathname;
  const hydrated = useHydrated();
  const returning = location.hash === 'resume' || location.hash.startsWith('plan=');
  const [landing] = useState(() => path === '/' && !returning);
  const cover = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [step, setStep] = useState(0);
  const [pull, setPull] = useState(0);
  const drag = useRef<{ id: number; x: number; y: number; captured: boolean } | null>(null);
  const enter = useRef<HTMLButtonElement>(null);
  // The server cannot see the return hash; wait for hydration so both renders agree.
  const open = hydrated && landing && path === '/' && phase !== 'done' && !returning;
  useEffect(() => {
    if (path !== '/' || returning) setPhase('done');
  }, [path, returning]);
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
  // Manual guide precedes the existing animation; reduced motion skips only animation.
  function play() {
    if (phase !== 'idle' && phase !== 'guide') return;
    setPull(0);
    if (phase === 'idle') { setPhase('guide'); return; }
    if (step < steps.length - 1) { setStep(step + 1); return; }
    setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'playing');
  }
  function skip() { setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'leaving'); }
  function release() { drag.current = null; setPull(0); }
  function down(event: ReactPointerEvent<HTMLElement>) {
    if ((phase !== 'idle' && phase !== 'guide') || !event.isPrimary) return;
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
  return <section ref={cover} tabIndex={-1} data-ready={hydrated} className={`home-cover is-${phase}`} role="dialog" aria-modal="true" aria-label="Portada de troop" style={{ '--pull': `${pull}px` } as CSSProperties}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={release} onLostPointerCapture={event => { if (event.target === event.currentTarget) release(); }}
    onWheel={event => { if (event.deltaY > 20) play(); }}
    onKeyDown={event => { if (event.key === 'Escape') skip(); else if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'PageDown') play(); }}
    onAnimationEnd={event => { if (event.target === event.currentTarget) setPhase('done'); }}>
    <img className="home-cover-photo" {...responsiveImage(mountain.url, 'full')} alt="" fetchPriority="high" width={1104} height={1472} draggable={false}/>
    <div className="home-cover-wash"/>
    <span className="home-cover-logo">troop<span className="brand-dot">.</span></span>
    {phase === 'idle' && <div className="home-cover-copy"><span>MADRID · SIERRA DE MADRID</span><p>Tu gente. <em>Tu próximo camino.</em></p><div className="home-cover-description">Encuentra personas con tu ritmo para correr o hacer trekking por Madrid y su sierra. Elige una quedada y comparte el camino.</div></div>}
    {phase === 'guide' && <div className="home-cover-guide" aria-live="polite">
      <span className="home-cover-step">0{step + 1} / 03</span>
      <div key={step} className="home-cover-step-copy"><h2>{steps[step]?.title}</h2><p>{steps[step]?.text}</p></div>
      <div className="home-cover-dots" aria-hidden="true">{steps.map((item, index) => <span key={item.title} className={index === step ? 'is-current' : ''}/>)}</div>
      <button type="button" className="home-cover-next" onClick={play}>{step === steps.length - 1 ? 'Descubrir' : 'Siguiente'}<ChevronUp/></button>
    </div>}
    {phase === 'idle' && <button ref={enter} type="button" className="home-cover-enter" onClick={play}><ChevronUp/>Desliza hacia arriba</button>}
    {(phase === 'playing' || phase === 'leaving') && <div className="home-cover-stage" aria-hidden="true">
      <div className="home-cover-grid" onAnimationEnd={event => { if (event.animationName === 'ob-tile-out') { event.stopPropagation(); setPhase(current => current === 'playing' ? 'leaving' : current); } }}>{meetupImages.slice(0, 9).map((image, index) => <div key={image.key} style={{ '--i': index, '--dx': `${(1 - index % 3) * 100}%`, '--dy': `${(1 - Math.floor(index / 3)) * 100}%` } as CSSProperties}><img {...responsiveImage(image.url, 'third')} alt=""/><img {...responsiveImage(meetupImages[(index + 5) % meetupImages.length]?.url, 'third')} alt=""/></div>)}</div>
    </div>}
    {phase !== 'leaving' && <button type="button" className="home-cover-skip" onClick={skip}>Saltar</button>}
  </section>;
}
