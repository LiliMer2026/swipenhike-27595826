import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Compass, Footprints, Mountain, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MeetupDetail } from '@/components/meetup-detail';
import { MeetupSwipe } from '@/components/meetup-swipe';
import { MeetupStories } from '@/components/meetup-stories';
import { SportVote } from '@/components/trust-controls';
import { filterMeetups, filtersSchema, dateLabel, type Meetup } from '@/lib/meetups';
import { meetupsQuery } from '@/lib/meetups.functions';
import mountain from '@/assets/paisaje-cumbres.asset.json';
import { FilterSelect } from '@/components/filter-select';

export const Route = createFileRoute('/')({
  validateSearch: filtersSchema,
  head: () => ({ meta: [
    { title: 'Swipe & Hike · Descubre tu próximo plan' },
    { name: 'description', content: 'Descubre planes de running y trekking en Madrid. Encuentra tu próxima quedada y solicita unirte a gente de tu ritmo.' },
    { property: 'og:title', content: 'Swipe & Hike · Descubre tu próximo plan' },
    { property: 'og:description', content: 'Running y trekking en Madrid y la sierra, con gente de tu ritmo.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(meetupsQuery),
  errorComponent: () => <div className="page-content"><h1>No pudimos cargar las quedadas</h1><Button onClick={() => window.location.reload()}>Volver a intentar</Button></div>,
  component: Discover,
});
function Discover() {
  const { data: meetups } = useSuspenseQuery(meetupsQuery);
  const filters = Route.useSearch();
  const navigate = useNavigate({ from: '/' });
  const items = useMemo(() => filterMeetups(meetups, filters), [meetups, filters]);
  const [passed, setPassed] = useState<string[]>([]);
  const [requested, setRequested] = useState<string[]>([]);
  const [detail, setDetail] = useState<Meetup | null>(null);
  const [join, setJoin] = useState(false);
  const [more, setMore] = useState(false);
  function update(next: Partial<typeof filters>) { void navigate({ search: prev => ({ ...prev, ...next }), replace: true }); }
  function open(item: Meetup, joining: boolean) { setDetail(item); setJoin(joining); }
  return <main className="discovery-home"><img className="discovery-backdrop" src={mountain.url} alt=""/><div className="discovery-wash"/><section className="swipe-home-content"><div className="discovery-title"><div><span className="eyebrow">MADRID · SIERRA DE MADRID</span><h1>Tu gente.<br/><em>Tu próximo camino.</em></h1></div><span className="discovery-signature">Swipe & Hike.</span></div><MeetupStories items={items} onDetail={item => open(item, false)}/><div className="filter-bar"><div className="sport-filters">{(['todos', 'running', 'trekking'] as const).map(sport => <Button key={sport} variant={filters.sport === sport ? 'default' : 'ghost'} onClick={() => update({ sport })}>{sport === 'todos' ? <Compass/> : sport === 'running' ? <Footprints/> : <Mountain/>}{sport === 'todos' ? 'Todos' : sport === 'running' ? 'Running' : 'Trekking'}</Button>)}</div><div className="other-filters"><Button variant={filters.women ? 'women' : 'outline'} onClick={() => update({ women: !filters.women })}><ShieldCheck/>Solo mujeres</Button><Button variant="outline" size="icon" title="Filtros" aria-label="Filtros" aria-expanded={more} onClick={() => setMore(value => !value)}><SlidersHorizontal/></Button></div></div>{more && <div className="expanded-filters">
<FilterSelect label="Día" value={filters.day} onChange={day => update({ day })} options={[{ value:'todos',label:'Cualquier día' }, ...[...new Set(meetups.map(item=>item.starts_at.slice(0,10)))].map(day=>({value:day,label:dateLabel(day+'T12:00:00Z')}))]}/>
<FilterSelect label="Ritmo running" value={filters.pace} onChange={pace=>update({pace})} options={[{value:'todos',label:'Todos los ritmos'},{value:'tranquilo',label:'Tranquilo · 6 min/km o más'},{value:'agil',label:'Ágil · menos de 6 min/km'}]}/>
<FilterSelect label="Ubicación" value={filters.location||'todos'} onChange={location=>update({location:location==='todos'?'':location})} options={[{value:'todos',label:'Todas las ubicaciones'},...[...new Set(meetups.map(item=>item.location))].sort().map(location=>({value:location,label:location}))]}/>
<Button variant="ghost" onClick={()=>update({sport:'todos',women:false,day:'todos',pace:'todos',location:''})}>Limpiar filtros</Button></div>}<MeetupSwipe items={items} excluded={[...passed, ...requested]} canUndo={passed.length > 0} onPass={item => setPassed(previous => [...previous, item.id])} onUndo={() => setPassed(previous => previous.slice(0, -1))} onJoin={item => open(item, true)} onDetail={item => open(item, false)}/><SportVote/></section>{detail && <MeetupDetail key={detail.id} meetup={detail} joinInitially={join} onClose={() => setDetail(null)} onRequested={() => setRequested(previous => [...previous, detail.id])} onDecline={() => setPassed(previous => previous.includes(detail.id) ? previous : [...previous, detail.id])}/>}</main>;
}
