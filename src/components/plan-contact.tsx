import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from './ui/button';
import { whatsappGroupUrl } from '@/lib/meetups';
import { useRitmoSession } from './ritmo-session';

export function PlanContact({ meetupId }: { meetupId: string; demo?: boolean }) {
  const { user } = useRitmoSession();
  // Read as the current user: the existing policy allows organizers and accepted members only.
  const contact = useQuery({
    queryKey: ['plan-contact', user?.id, meetupId],
    enabled: Boolean(user),
    gcTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('meetup_links').select('whatsapp_url').eq('meetup_id', meetupId).maybeSingle();
      if (error) throw new Error('No se pudo cargar el contacto');
      return data?.whatsapp_url ?? null;
    },
  });
  const url = user ? contact.data : null;
  const valid = url ? whatsappGroupUrl(url) : null;
  return <section className="plan-contact" aria-label="Contacto y coordinación">
    <h3><MessageCircle aria-hidden="true"/>Contacto y coordinación</h3>
    <p>Quien organiza podrá contactarte por el teléfono o email que indiques en tu solicitud. Ese contacto no se muestra públicamente.</p>
    <p>Quien organiza puede contactar posteriormente o añadir un grupo privado de WhatsApp. Si hay grupo, solo tendrás acceso cuando te acepte.</p>
    {user && contact.isError ? <p role="status">No pudimos cargar el enlace. Vuelve a abrir el plan para intentarlo de nuevo.</p> : valid ? <Button asChild variant="outline"><a href={valid ?? undefined} target="_blank" rel="noopener noreferrer">Abrir grupo de WhatsApp <ArrowUpRight/></a></Button> : <p className="plan-contact-private">Si hay un grupo, el enlace solo está disponible para quien organiza y las personas con plaza aceptada.</p>}
  </section>;
}