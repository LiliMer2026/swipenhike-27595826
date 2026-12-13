import { Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { Meetup } from '@/lib/meetups';

export async function copyMeetupLink(id:string){
 try { await navigator.clipboard.writeText(`${window.location.origin}/quedada/${id}`); toast.success('Enlace copiado.'); }
 catch { toast.error('No se pudo copiar. Copia la dirección desde el navegador.'); }
}
/** Shares a plan's own public page (never the private WhatsApp group link). */
export function ShareMeetup({ meetup }: { meetup: Meetup }) {
  return <div className="share-row" role="group" aria-label="Compartir esta quedada">
    <Button type="button" variant="outline" size="sm" onClick={() => copyMeetupLink(meetup.id)}><Link2/>Copiar enlace</Button>
  </div>;
}
