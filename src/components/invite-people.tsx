import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Search, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { searchInvitees, sendInvitation } from '@/lib/invitations.functions';
import type { Meetup } from '@/lib/meetups';

/** Invite someone to a plan by name. The invited person still sends a request that the organizer answers. */
export function InvitePeople({ meetup, onClose }: { meetup: Meetup; onClose: () => void }) {
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => { const timer = window.setTimeout(() => setTerm(text.trim()), 250); return () => window.clearTimeout(timer); }, [text]);
  const search = useServerFn(searchInvitees);
  const send = useServerFn(sendInvitation);
  const client = useQueryClient();
  const key = ['invitees', meetup.id, term];
  const people = useQuery({ queryKey: key, queryFn: () => search({ data: { meetupId: meetup.id, text: term } }), enabled: term.length >= 2 });
  const inviting = useMutation({ mutationFn: send, onSuccess: async () => { toast.success('Invitación enviada.'); await client.invalidateQueries({ queryKey: ['invitees', meetup.id] }); }, onError: error => toast.error(error instanceof Error ? error.message : 'No se pudo invitar.') });
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="detail-dialog invite-dialog"><DialogTitle>Invitar a la quedada</DialogTitle><DialogDescription>{meetup.title}. La persona invitada la verá en «Invitaciones» y, si acepta, enviará su solicitud a quien organiza.</DialogDescription>
    <label className="invite-search"><span>Buscar por nombre</span><span className="invite-search-field"><Search aria-hidden="true"/><input type="search" autoComplete="off" maxLength={60} placeholder="Escribe al menos 2 letras" value={text} onChange={event => setText(event.target.value)}/></span></label>
    <div aria-live="polite">
      {term.length < 2 ? <p className="plan-requests-empty">Busca a la persona que quieres invitar.</p>
      : people.isPending ? <p className="plan-requests-empty">Buscando…</p>
      : people.isError ? <p className="plan-requests-empty">No pudimos buscar. <button type="button" className="invite-retry" onClick={() => void people.refetch()}>Volver a intentar</button></p>
      : people.data.length === 0 ? <p className="plan-requests-empty">No encontramos a nadie con ese nombre.</p>
      : <ul className="invite-results">{people.data.map(person => <li key={person.id}><span className="avatar" aria-hidden="true">{person.name.slice(0, 1)}</span><div><b>{person.name}</b>{person.zone && <span>{person.zone}</span>}</div>
          {person.invited ? <span className="request-pill request-pill-aceptada"><Check aria-hidden="true"/>Invitada</span> : <Button size="sm" disabled={inviting.isPending} aria-label={`Invitar a ${person.name}`} onClick={() => inviting.mutate({ data: { meetupId: meetup.id, inviteeId: person.id } })}><UserPlus/>Invitar</Button>}</li>)}</ul>}
    </div>
  </DialogContent></Dialog>;
}
