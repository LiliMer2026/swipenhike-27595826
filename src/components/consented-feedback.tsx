import { useEffect } from 'react';
import { canTrack, onConsentChange } from '@/lib/consent';

type TrackingWindow = Window & { _uxa?: { push: (command: unknown[]) => unknown } };

export function ConsentedFeedback() {
  useEffect(() => {
    let disposed = false;
    let revision = 0;
    let stopped = false;
    const sync = async () => {
      const current = ++revision;
      const allowed = await canTrack('analytics');
      if (disposed || current !== revision) return;
      const tracking = window as TrackingWindow;
      if (!allowed) {
        // The documented optout command stops collection and clears the provider's analytics cookies.
        if (document.querySelector('script[data-feedback-tag]')) {
          tracking._uxa?.push(['optout']);
          stopped = true;
        }
        return;
      }
      // Remove only the provider's documented opt-out cookie after a new, explicit grant.
      const wasOptedOut = stopped || document.cookie.split(';').some(cookie => cookie.trim().startsWith('_cs_optout='));
      if (wasOptedOut) {
        const expired = '_cs_optout=; Max-Age=0; Path=/; SameSite=Lax';
        document.cookie = expired;
        const labels = location.hostname.split('.');
        for (let index = 0; index < labels.length - 1; index++) {
          document.cookie = `${expired}; Domain=${labels.slice(index).join('.')}`;
        }
        if (document.querySelector('script[data-feedback-tag]')) tracking._uxa?.push(['session:start:newVisitor']);
        stopped = false;
      }
      const add = async () => {
        if (disposed || current !== revision || !(await canTrack('analytics'))) return;
        if (document.querySelector('script[data-feedback-tag]')) return;
        const tag = document.createElement('script');
        tag.src = 'https://t.contentsquare.net/uxa/105dd58865ff5.js';
        tag.defer = true;
        tag.setAttribute('data-feedback-tag', '');
        document.head.appendChild(tag);
      };
      if ('requestIdleCallback' in window) window.requestIdleCallback(() => { void add(); }, { timeout: 4000 });
      else setTimeout(() => { void add(); }, 2000);
    };
    const schedule = () => { void sync(); };
    const unsubscribe = onConsentChange(schedule);
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => { disposed = true; revision++; unsubscribe(); window.removeEventListener('load', schedule); };
  }, []);
  return null;
}
