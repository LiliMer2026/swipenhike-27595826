import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Users } from 'lucide-react';
import { listPlanAttendees } from '@/lib/plan-attendees.functions';
import { useRitmoSession } from './ritmo-session';

export function PlanAttendees({ meetupId, variant = 'list', organizerName }: { meetupId: string; variant?: 'list' | 'compact' | 'expandable'; organizerName?: string }) {
  const { user } = useRitmoSession();
  const fetchPeople = useServerFn(listPlanAttendees);
  const { data: people = [], isPending, isError } = useQuery({ queryKey: ['plan-attendees', user?.id, meetupId], enabled: Boolean(user), queryFn: () => fetchPeople({ data: { meetupId } }), staleTime: 60000 });
  const summary = <><span className="attendee-avatars" aria-hidden="true">{people.slice(0, 4).map(person => <span className="avatar" key={person.id} title={person.name}>{person.photo ? <img src={person.photo} width={32} height={32} alt="" loading="lazy"/> : person.name.slice(0, 1)}</span>)}</span><span><b>Quiénes van{people.length > 0 && ` · ${people.length}`}</b><span>{!user ? organizerName ? `Organiza ${organizerName}` : 'Entra para ver el grupo' : isError ? 'No se pudo cargar el grupo' : isPending ? 'Cargando el grupo…' : people.length ? `${people.slice(0, 2).map(person => variant === 'compact' ? person.name.split(' ')[0] : person.name).join(', ')}${people.length > 2 ? ` y ${people.length - 2} más` : ''}` : 'Todavía no hay asistentes confirmados'}</span></span></>;
  const list = <ul className="attendee-list" aria-label="Asistentes confirmados">{people.map(person => <li key={person.id}><span className="avatar">{person.photo ? <img src={person.photo} width={36} height={36} alt="" loading="lazy"/> : person.name.slice(0, 1)}</span><span>{person.name}{person.organizer && <small>Organiza</small>}</span></li>)}</ul>;
  if (variant === 'compact') return <div className="plan-attendees attendee-summary" aria-label="Quiénes van">{summary}</div>;
  if (variant === 'expandable') return <details className="plan-attendees attendee-expandable" aria-label="Quiénes van"><summary className="attendee-summary">{summary}</summary>{list}</details>;
  return <section className="plan-attendees" aria-label="Quiénes van"><h3><Users/>Quiénes van</h3>{!user || isPending || isError || !people.length ? <p>{!user ? 'Entra para ver quiénes van a esta quedada.' : isError ? 'No pudimos cargar el grupo. Vuelve a abrir el plan.' : isPending ? 'Cargando el grupo…' : 'Todavía no hay asistentes confirmados.'}</p> : list}</section>;
}