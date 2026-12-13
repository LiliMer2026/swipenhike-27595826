import { Link2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { shareText, type Meetup } from '@/lib/meetups';

/** Shares a plan's own public page (never the private WhatsApp group link). */
export function ShareMeetup({ meetup }: { meetup: Meetup }) {
  const link = () => `${window.location.origin}/quedada/${meetup.id}`;
  return <div className="share-row" role="group" aria-label="Compartir esta quedada">
    <Button type="button" variant="outline" size="sm" onClick={() => { window.open(`https://wa.me/?text=${encodeURIComponent(shareText(meetup, link()))}`, '_blank', 'noopener,noreferrer'); }}><Send/>Compartir por WhatsApp</Button>
    <Button type="button" variant="outline" size="sm" onClick={async () => {
      try { await navigator.clipboard.writeText(link()); toast.success('Enlace copiado.'); }
      catch { toast.error('No se pudo copiar. Copia la dirección desde el navegador.'); }
    }}><Link2/>Copiar enlace</Button>
  </div>;
}
