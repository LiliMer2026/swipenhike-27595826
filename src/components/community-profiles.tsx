import { AuthLink } from '@/components/auth-link';
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { PublicProfile } from './trust-controls';
import { useRitmoSession } from './ritmo-session';
import { listCompatibleProfiles, listInvitablePlans, sendInvitation } from '@/lib/invitations.functions';
import { dateLabel, paceLabel, trekPaceLabel } from '@/lib/meetups';

type Person = { id: string; name: string };
function InviteToPlans({ person, onClose }: { person: Person; onClose: () => void }) {
  const fetchPlans = useServerFn(listInvitablePlans); const send = useServerFn(sendInvitation); const client = useQueryClient();
  const key = ['invitable-plans', person.id];
  const plans = useQuery({ queryKey: key, queryFn: () => fetchPlans({ data: { inviteeId: person.id } }) });
  const inviting = useMutation({ mutationFn: send, onSuccess: async () => { toast.success(`Invitación enviada a ${person.name}.`); await client.invalidateQueries({ queryKey: key }); }, onError: error => toast.error(error instanceof Error ? error.message : 'No se pudo invitar.') });
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="detail-dialog invite-dialog"><DialogTitle>Invitar a {person.name}</DialogTitle><DialogDescription>Elige una de tus próximas quedadas. La verá en «Invitaciones» y, si acepta, enviará su solicitud.</DialogDescription>
    {plans.isPending ? <p className="plan-requests-empty">Cargando tus quedadas…</p>
    : plans.isError ? <><p role="alert">No pudimos cargar tus quedadas.</p><Button variant="outline" onClick={() => void plans.refetch()}>Volver a intentar</Button></>
    : plans.data.length === 0 ? <><p className="plan-requests-empty">No tienes quedadas próximas abiertas a las que invitar. Publica una o apúntate a alguna.</p><Button asChild variant="outline"><Link to="/publicar">Publicar una quedada <ArrowUpRight/></Link></Button></>
    : <ul className="invite-results">{plans.data.map(plan => <li key={plan.id}><span className="avatar" aria-hidden="true">{plan.sport === 'running' ? 'R' : 'T'}</span><div><b>{plan.title}</b><span>{dateLabel(plan.starts_at)} · {plan.location}</span></div>
        {plan.invited ? <span className="request-pill request-pill-aceptada"><Check aria-hidden="true"/>Invitada</span> : <Button size="sm" disabled={inviting.isPending} aria-label={`Invitar a ${plan.title}`} onClick={() => inviting.mutate({ data: { meetupId: plan.id, inviteeId: person.id } })}><UserPlus/>Invitar</Button>}</li>)}</ul>}
  </DialogContent></Dialog>;
}
/** People whose pace or level fits yours, each with an invite to one of your plans. */
export function CommunityProfiles() {
  const { user } = useRitmoSession();
  const [inviting, setInviting] = useState<Person | null>(null);
  const fetchPeople = useServerFn(listCompatibleProfiles);
  const people = useQuery({ queryKey: ['compatible-profiles', user?.id], enabled: Boolean(user), queryFn: () => fetchPeople(), staleTime: 300000 });
  return <section className="community-profiles" aria-labelledby="community-profiles-title"><h2 id="community-profiles-title">Perfiles compatibles contigo</h2>
    {!user ? <><p>Entra para descubrir gente de tu ritmo e invitarla a tus rutas.</p><Button asChild><AuthLink>Entrar <ArrowUpRight/></AuthLink></Button></>
    : people.isPending ? <p>Buscando gente de tu ritmo…</p>
    : people.isError ? <><p role="alert">No pudimos cargar los perfiles compatibles.</p><Button variant="outline" onClick={() => void people.refetch()}>Volver a intentar</Button></>
    : !people.data.hasProfile ? <><p>Completa tu perfil para encontrar gente de tu ritmo.</p><Button asChild><Link to="/perfil">Completar perfil <ArrowUpRight/></Link></Button></>
    : people.data.people.length === 0 ? <p>Todavía no hay perfiles de tu ritmo. Aparecerán aquí cuando se unan más personas.</p>
    : <ul className="community-list">{people.data.people.map(person => <li key={person.id}><div className="community-who">{person.photo ? <img className="community-photo" src={person.photo} alt={`Foto de ${person.name}`} width={56} height={56} loading="lazy"/> : <span className="avatar community-photo" aria-hidden="true">{person.name.slice(0, 1)}</span>}<div><b>{person.name}</b><span>{[person.zone, person.pace !== null ? `${paceLabel(person.pace)} min/km` : '', person.trek_pace ? `Trekking ${trekPaceLabel(person.trek_pace).toLowerCase()}` : ''].filter(Boolean).join(' · ')}</span></div></div>
        <ul className="community-reasons">{person.reasons.map(reason => <li key={reason}><Check aria-hidden="true"/>{reason}</li>)}</ul>
        <div className="community-actions"><PublicProfile id={person.id} label="Ver perfil"/><Button size="sm" aria-label={`Invitar a ${person.name} a una de tus rutas`} onClick={() => setInviting({ id: person.id, name: person.name })}><UserPlus/>Invitar</Button></div></li>)}</ul>}
    {inviting && <InviteToPlans key={inviting.id} person={inviting} onClose={() => setInviting(null)}/>}
  </section>;
}
