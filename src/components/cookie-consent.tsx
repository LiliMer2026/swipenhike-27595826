import { useEffect, useRef, useState } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import * as Dialog from '@radix-ui/react-dialog';
import { Cookie, ShieldCheck } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { needsAnswer, onConsentChange, readChoice, saveChoices } from '@/lib/consent';

export function CookieConsent() {
  const path = useRouterState({ select: state => state.location.pathname });
  const policy = path === '/legal';
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [privacySignal, setPrivacySignal] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    const sync = () => {
      setAnalytics(readChoice('analytics') === 'granted');
      setPrivacySignal((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
    };
    sync();
    void needsAnswer(['analytics']).then(answer => { if (active) setOpen(answer); });
    const stop = onConsentChange(() => { sync(); setOpen(false); });
    return () => { active = false; stop(); };
  }, []);
  useEffect(() => {
    if (!open || policy) return;
    const content = document.getElementById('app-content');
    if (!content) return;
    const previous = content.inert;
    content.inert = true;
    return () => { content.inert = previous; };
  }, [open, policy]);
  useEffect(() => {
    if (!policy || !open || !panel.current) return;
    const measure = () => document.documentElement.style.setProperty('--cookie-panel-height', `${panel.current?.offsetHeight ?? 0}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(panel.current);
    measure();
    return () => { observer.disconnect(); document.documentElement.style.removeProperty('--cookie-panel-height'); };
  }, [policy, open]);
  const save = (granted: boolean) => { saveChoices({ analytics: granted ? 'granted' : 'denied' }); setOpen(false); };
  const content = <>
    <div className="cookie-mark"><Cookie aria-hidden="true" /><span>TÚ ELIGES</span></div>
    {policy ? <h2 id="cookie-title">{settings ? 'Configuración de cookies' : 'Un poco de confianza.'}</h2> : <Dialog.Title asChild><h2 id="cookie-title">{settings ? 'Configuración de cookies' : 'Un poco de confianza.'}</h2></Dialog.Title>}
    {policy ? <p id="cookie-description">Contamos visitas sin identificarte. Si aceptas, también medimos clics y usamos cookies para entender cómo navegas. Esto nos ayuda a mejorar troop.</p> : <Dialog.Description asChild><p id="cookie-description">Contamos visitas sin identificarte. Si aceptas, también medimos clics y usamos cookies para entender cómo navegas. Esto nos ayuda a mejorar troop.</p></Dialog.Description>}
    <Link to="/legal" className="cookie-policy">Privacidad y condiciones</Link>
    {settings && <div className="cookie-options">
      <div className="cookie-option"><div><strong>Necesarias</strong><p>Permiten acceder y mantener la seguridad del sitio.</p></div><span className="cookie-essential"><ShieldCheck aria-hidden="true" /> Siempre activas</span></div>
      <div className="cookie-option"><label htmlFor="cookie-analytics"><strong>Analítica</strong><span>Proporcionada por Lovable y Hotjar / Contentsquare. Mide las visitas y la navegación para mejorar la experiencia.</span></label><Switch id="cookie-analytics" aria-label="Permitir analítica" checked={analytics} disabled={privacySignal} onCheckedChange={setAnalytics} /></div>
      {privacySignal && <p className="cookie-signal">Respetamos la señal de privacidad de tu navegador. La analítica opcional está desactivada.</p>}
    </div>}
    {settings ? <><button className="cookie-choice cookie-save" onClick={() => save(analytics)}>Guardar preferencias</button><button className="cookie-config" onClick={() => setSettings(false)}>Volver</button></> : <><div className="cookie-actions"><button className="cookie-choice" onClick={() => save(false)}>Rechazar todas</button><button className="cookie-choice" onClick={() => save(true)}>Aceptar todas</button></div><button className="cookie-config" onClick={() => setSettings(true)}>Configurar cookies</button></>}
  </>;
  return <>
    <div className="cookie-access"><button onClick={() => { setAnalytics(readChoice('analytics') === 'granted'); setSettings(true); setOpen(true); }}><Cookie aria-hidden="true" />Configuración de cookies</button></div>
    {policy ? open && <div ref={panel} className="cookie-panel cookie-policy-panel" role="region" aria-labelledby="cookie-title">{content}</div> : <Dialog.Root open={open} modal><Dialog.Portal><Dialog.Overlay className="cookie-backdrop" /><Dialog.Content className="cookie-panel" aria-labelledby="cookie-title" aria-describedby="cookie-description" onEscapeKeyDown={event => event.preventDefault()} onPointerDownOutside={event => event.preventDefault()} onInteractOutside={event => event.preventDefault()}>{content}</Dialog.Content></Dialog.Portal></Dialog.Root>}
  </>;
}
