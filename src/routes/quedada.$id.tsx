import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { responsiveImage } from '@/lib/responsive-image';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowUpRight, CalendarDays, Clock, Gauge, MapPin, Mountain, Users } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { MeetupDetail } from '@/components/meetup-detail';
import { MeetupMap } from '@/components/meetup-map';
import { ShareMeetup } from '@/components/share-meetup';
import { PlanAttendees } from '@/components/plan-attendees';
import { PlanContact } from '@/components/plan-contact';
import { meetupQuery } from '@/lib/meetups.functions';
import { dateLabel, durationLabel, isFull, paceLabel, timeLabel, trekPaceLabel } from '@/lib/meetups';
import { meetupImage } from '@/lib/meetup-images';
import { pageMeta } from '@/lib/page-meta';

export const Route = createFileRoute('/quedada/$id')({
  loader: async ({ context, params }) => {
    if (!z.uuid().safeParse(params.id).success) throw notFound();
    const meetup = await context.queryClient.ensureQueryData(meetupQuery(params.id));
    if (!meetup) throw notFound();
    return { title: meetup.title, summary: `${meetup.sport === 'running' ? 'Running' : 'Trekking'} · ${dateLabel(meetup.starts_at)} · ${meetup.location} · ${meetup.distance} km` };
  },
  head: ({ loaderData }) => loaderData ? pageMeta(loaderData.title, loaderData.summary) : { meta: [{ title: 'Quedada · troop' }, { name: 'robots', content: 'noindex' }] },
  errorComponent: () => <main className="page-content"><h1>No pudimos cargar esta quedada.</h1><Button onClick={() => window.location.reload()}>Volver a intentar</Button></main>,
  notFoundComponent: () => <main className="page-content"><div className="eyebrow">ENLACE NO DISPONIBLE</div><h1>Esta quedada ya no está disponible.</h1><p>Puede que se haya retirado o que el enlace no sea correcto.</p><Button asChild><Link to="/">Descubrir otras quedadas <ArrowUpRight/></Link></Button></main>,
  component: SharedMeetup,
});

function SharedMeetup() {
  const { id } = Route.useParams();
  const { data: meetup } = useSuspenseQuery(meetupQuery(id));
  const [open, setOpen] = useState(false);
  if (!meetup) return null;
  const image = meetupImage(meetup);
  const past = new Date(meetup.starts_at).getTime() <= Date.now();
  const closed = past || meetup.status !== 'activa';
  const running = meetup.sport === 'running';
  return <main className="page-content shared-plan">
    <div className="shared-plan-cover"><img {...responsiveImage(image.url, 'wide')} alt={image.label} width={768} height={1153} fetchPriority="high"/><div className="card-shade"/>
      <div><span className="featured-date">{running ? 'Running' : 'Trekking'}</span><h1>{meetup.title}</h1><p>Organiza {meetup.organizer_name}</p></div></div>
    <ul className="shared-plan-facts">
      <li><CalendarDays/>{dateLabel(meetup.starts_at)} · {timeLabel(meetup.starts_at)}</li>
      <li><MapPin/>{meetup.location}</li>
      <li><Mountain/>{meetup.distance} km · {meetup.elevation} m de desnivel</li>
      {meetup.duration_min && <li><Clock/>Duración estimada: {durationLabel(meetup.duration_min)}</li>}
      {(running || meetup.trek_pace) && <li><Gauge/>{running ? `Ritmo ${paceLabel(meetup.pace)} min/km` : `Ritmo ${trekPaceLabel(meetup.trek_pace).toLowerCase()}`}</li>}
      <li><Users/>{closed ? (meetup.status === 'cancelada' ? 'Quedada cancelada' : past ? 'Esta quedada ya pasó' : 'Inscripciones cerradas') : isFull(meetup) ? 'Grupo completo · hay lista de espera' : `${meetup.spots} ${meetup.spots === 1 ? 'plaza libre' : 'plazas libres'}`}</li>
    </ul>
    <PlanAttendees meetupId={meetup.id}/>
    {meetup.description && <p>{meetup.description}</p>}
    <PlanContact meetupId={meetup.id} demo={meetup.demo}/>
    <MeetupMap routeUrl={meetup.route_url}/>
    <div className="shared-plan-actions">
      {closed ? <Button asChild><Link to="/">Descubrir otras quedadas <ArrowUpRight/></Link></Button> : <Button onClick={() => setOpen(true)}>{isFull(meetup) ? 'Ver plan y lista de espera' : 'Ver plan y pedir unirme'} <ArrowUpRight/></Button>}
      <ShareMeetup meetup={meetup}/>
    </div>
    {open && <MeetupDetail meetup={meetup} joinInitially onClose={() => setOpen(false)}/>}
  </main>;
}
