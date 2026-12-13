import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRitmoSession } from './ritmo-session';
import { shouldShowOnboarding } from '@/lib/profile-actions';
import { meetupImages } from '@/lib/meetup-images';
import mountain from '@/assets/montana-onboarding.asset.json';

const STEPS = [
  { title: 'Desliza planes, no personas.', text: 'A la derecha te apuntas. A la izquierda, pasas.' },
  { title: 'Tu ritmo manda.', text: 'Te avisamos si un plan va muy por encima o muy por debajo del tuyo.' },
  { title: 'Quien organiza te acepta.', text: 'Entonces se abre el grupo y solo queda salir a caminar.' },
];
const seenKey = (userId: string) => `swipehike-onboarding-${userId}`;

/** Welcome shown once after sign-up: an intro animation (photo grid closing into the mountain), then three short steps. */
export function Onboarding() {
  const { user, profile, ready } = useRitmoSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<'intro' | 'steps'>('intro');
  const [step, setStep] = useState(0);
  const skip = useRef<HTMLButtonElement>(null);
  const userId = user?.id;
  useEffect(() => {
    if (!userId) { setOpen(false); return; }
    let seen = false;
    try { seen = window.localStorage.getItem(seenKey(userId)) !== null; } catch { /* storage blocked: show it */ }
    if (!shouldShowOnboarding({ ready, userId, hasProfile: Boolean(profile), seen })) return;
    // People who prefer reduced motion skip the intro animation and land on the steps.
    setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'steps' : 'intro');
    setStep(0); setOpen(true);
  }, [ready, userId, profile]);
  useEffect(() => { if (open) skip.current?.focus(); }, [open]);
  function close(toProfile: boolean) {
    if (userId) { try { window.localStorage.setItem(seenKey(userId), '1'); } catch { /* ignore */ } }
    setOpen(false);
    if (toProfile) void navigate({ to: '/perfil' });
  }
  if (!open) return null;
  const current = STEPS[step] ?? STEPS[0];
  const last = step >= STEPS.length - 1;
  return <div className={`onboarding is-${phase}`} role="dialog" aria-modal="true" aria-label="Bienvenida a Swipe & Hike" onKeyDown={event => { if (event.key === 'Escape') close(false); }}>
    <button ref={skip} type="button" className="onboarding-skip" onClick={() => phase === 'intro' ? setPhase('steps') : close(false)}>{phase === 'intro' ? 'Saltar animación' : 'Saltar'}</button>
    {phase === 'intro' ? <div className="onboarding-intro" aria-hidden="true">
      <span className="onboarding-logo">swipe&amp;hike.</span>
      <div className="onboarding-lines"><i/><i/><i/></div>
      <div className="onboarding-grid">{meetupImages.slice(0, 9).map((image, index) => <div key={image.key} className={index === 4 ? 'onboarding-center' : ''} style={{ '--i': index, '--dx': `${(1 - index % 3) * 100}%`, '--dy': `${(1 - Math.floor(index / 3)) * 100}%` } as CSSProperties}><img src={image.url} alt=""/><img src={meetupImages[(index + 5) % meetupImages.length]?.url} alt=""/></div>)}</div>
      <img className="onboarding-peak" src={mountain.url} alt="" onAnimationEnd={() => setPhase('steps')}/>
    </div> : <div className="onboarding-steps">
      <img className="onboarding-mountain" src={mountain.url} alt="" width={1104} height={1472}/>
      <div className="onboarding-copy" key={step} aria-live="polite"><span>{String(step + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}</span><h2>{current?.title}</h2><p>{current?.text}</p></div>
      <div className="onboarding-dots" aria-hidden="true">{STEPS.map((item, index) => <i key={item.title} className={index === step ? 'is-active' : ''}/>)}</div>
      <Button className="onboarding-next" onClick={() => last ? close(true) : setStep(step + 1)}>{last ? 'Completar mi perfil' : 'Siguiente'}<ArrowUpRight/></Button>
    </div>}
  </div>;
}
