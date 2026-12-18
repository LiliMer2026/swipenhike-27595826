import { createFileRoute, useNavigate, useLocation } from '@tanstack/react-router';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Compass, Footprints, Mountain, ShieldCheck, SlidersHorizontal, Layers, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MeetupDetail } from '@/components/meetup-detail';
import { MeetupSwipe } from '@/components/meetup-swipe';
import { MeetupList } from '@/components/meetup-list';
import { recoverPassed, resolveDiscoveryView, withoutRequested } from '@/lib/discovery-state';
import { useRitmoSession } from '@/components/ritmo-session';
import { supabase } from '@/integrations/supabase/client';
import { MeetupStories } from '@/components/meetup-stories';
import { filterMeetups, filtersSchema, NEAR_OPTIONS, PACE_LEVELS, RANGE_FILTERS, type Meetup } from '@/lib/meetups';
import { meetupsQuery } from '@/lib/meetups.functions';
import discoveryTexture from '@/assets/discovery-green-texture.asset.json';
import { toast } from 'sonner';
import type { Point } from '@/lib/geo';
import { FilterSelect } from '@/components/filter-select';
import { DayFilter, PlaceFilter } from '@/components/discovery-filters';

export const Route = createFileRoute('/')({
  validateSearch: filtersSchema,
  head: () => ({ meta: [
    { title: 'troop · Descubre tu próximo plan' },
    { name: 'description', content: 'Descubre planes de running y trekking en Madrid. Encuentra tu próxima quedada y solicita unirte a gente de tu ritmo.' },
    { property: 'og:title', content: 'troop · Descubre tu próximo plan' },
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
  const [position, setPosition] = useState<Point | null>(null);
  const { user, ready } = useRitmoSession();
  const queryClient = useQueryClient();
  const [sentRequests, setSentRequests] = useState<{ userId: string | undefined; ids: string[] }>({ userId: undefined, ids: [] });
  const requested = sentRequests.userId === user?.id ? sentRequests.ids : [];
  const myRequests = useQuery({
    queryKey: ['discovery-requests', user?.id, meetups.map(plan => plan.id)],
    enabled: ready && Boolean(user),
    gcTime: 0,
    queryFn: async () => {
      if (!user || !meetups.length) return [];
      const ids: string[] = [];
      // Scope before paging, and continue even when the service returns a short page.
      for (let offset = 0; ; ) {
        const { data, error } = await supabase.from('requests').select('id,meetup_id').eq('profile_id', user.id).in('meetup_id', meetups.map(plan => plan.id)).order('id').range(offset, offset + 79);
        if (error) throw new Error('No pudimos comprobar tus solicitudes.');
        if (!data.length) return ids;
        ids.push(...data.map(request => request.meetup_id));
        offset += data.length;
      }
    },
  });
  const items = useMemo(() => {
    if (!ready || (user && (myRequests.isPending || myRequests.isError))) return [];
    return filterMeetups(withoutRequested(meetups, [...(user ? myRequests.data ?? [] : []), ...requested]), filters, position);
  }, [meetups, filters, position, ready, user, myRequests.data, myRequests.isPending, myRequests.isError, requested]);
  const extra = [filters.day, PACE_LEVELS.some(level => level.value === filters.pace) ? filters.pace : 'todos', filters.zone, filters.near, filters.km, filters.climb, filters.time].filter(value => value !== 'todos').length + (filters.location ? 1 : 0);
  // The position stays in this tab only: it is never saved or put in the link.
  function locate() { if (!('geolocation' in navigator)) { toast.error('Tu navegador no permite compartir la ubicación.'); return; } navigator.geolocation.getCurrentPosition(found => setPosition({ lat: found.coords.latitude, lng: found.coords.longitude }), () => toast.error('No pudimos obtener tu ubicación. Revisa el permiso del navegador.'), { maximumAge: 600000, timeout: 10000 }); }
  const [passed, setPassed] = useState<string[]>([]);
  const [detail, setDetail] = useState<Meetup | null>(null);
  const [join, setJoin] = useState(false);
  const [more, setMore] = useState(false);
  const [desktopOnly, setDesktopOnly] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    const sync = () => setDesktopOnly(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  const activeView = resolveDiscoveryView(filters.view, desktopOnly);
  const location = useLocation();
  useEffect(() => {
    const id = new URLSearchParams(location.hash).get('plan');
    const item = id ? meetups.find(plan => plan.id === id) : undefined;
    if (item) { setDetail(item); setJoin(true); setPassed(items.slice(0, items.findIndex(plan => plan.id === id)).map(plan => plan.id)); }
  }, [location.hash, meetups]);
  function update(next: Partial<typeof filters>) { void navigate({ search: prev => ({ ...prev, ...next }), replace: true }); }
  function clearFilters() { update({ sport: 'todos', women: false, day: 'todos', pace: 'todos', location: '', zone: 'todos', near: 'todos', km: 'todos', climb: 'todos', time: 'todos' }); setMore(false); }
  function open(item: Meetup, joining: boolean) { setDetail(item); setJoin(joining); }
  return <main className="discovery-home"><img className="discovery-backdrop" src={discoveryTexture.url} alt="" width={736} height={1308} fetchPriority="high"/><div className="discovery-wash" aria-hidden="true"/><section className="swipe-home-content"><div className="discovery-title"><div><span className="eyebrow">MADRID · SIERRA DE MADRID</span><h1>Tu gente.<br/><em>Tu próximo camino.</em></h1></div><span className="discovery-signature">troop.</span></div><MeetupStories items={items} onDetail={item => open(item, false)}/><div className="filter-bar"><div className="sport-filters">{(['todos', 'running', 'trekking'] as const).map(sport => <Button key={sport} variant={filters.sport === sport ? 'default' : 'ghost'} onClick={() => update({ sport })}>{sport === 'todos' ? <Compass/> : sport === 'running' ? <Footprints/> : <Mountain/>}{sport === 'todos' ? 'Todos' : sport === 'running' ? 'Running' : 'Trekking'}</Button>)}</div><div className="other-filters"><Button variant={filters.women ? 'women' : 'outline'} onClick={() => update({ women: !filters.women })}><ShieldCheck/>Solo mujeres</Button><Button variant={extra ? 'default' : 'outline'} size="icon" className="filters-toggle" title="Filtros" aria-label={extra ? `Filtros · ${extra} activos` : 'Filtros'} aria-expanded={more} onClick={() => setMore(value => !value)}><SlidersHorizontal/>{extra > 0 && <span aria-hidden="true">{extra}</span>}</Button></div></div>{more && <div className="expanded-filters">
<DayFilter value={filters.day} onChange={day => update({ day })}/>
<PlaceFilter value={filters.location ?? ''} items={meetups} onChange={location => update({ location, zone: 'todos' })}/>
<FilterSelect label="Distancia de ti" value={filters.near} onChange={near => { update({ near }); if (near !== 'todos' && !position) locate(); }} options={[{ value:'todos',label:'Cualquier distancia' }, ...NEAR_OPTIONS]}/>
<FilterSelect label="Kilómetros" value={filters.km} onChange={km => update({ km })} options={[{ value:'todos',label:'Cualquier distancia' }, ...RANGE_FILTERS.km.map(({ value, label }) => ({ value, label }))]}/>
<FilterSelect label="Desnivel" value={filters.climb} onChange={climb => update({ climb })} options={[{ value:'todos',label:'Cualquier desnivel' }, ...RANGE_FILTERS.climb.map(({ value, label }) => ({ value, label }))]}/>
<FilterSelect label="Duración" value={filters.time} onChange={time => update({ time })} options={[{ value:'todos',label:'Cualquier duración' }, ...RANGE_FILTERS.time.map(({ value, label }) => ({ value, label }))]}/>
<FilterSelect label="Ritmo" value={PACE_LEVELS.some(level => level.value === filters.pace) ? filters.pace : 'todos'} onChange={pace=>update({pace})} options={[{value:'todos',label:'Todos los ritmos'},...PACE_LEVELS]}/>
<div className="filters-actions"><Button variant="ghost" onClick={clearFilters}>Limpiar filtros</Button><Button onClick={() => setMore(false)}>Aplicar</Button></div>{filters.near !== 'todos' && <p className="filters-note" role="status">{position ? 'Distancia aproximada en línea recta hasta el punto o la zona de salida. Tu ubicación no se guarda.' : <>Para filtrar por distancia necesitamos tu ubicación. <button type="button" onClick={locate}>Usar mi ubicación</button></>}</p>}</div>}{!desktopOnly && <div className="discovery-view-bar"><div role="group" aria-label="Vista de planes" className="discovery-view-select"><Button size="icon" variant={activeView !== 'listado' ? 'default' : 'outline'} aria-label="Vista swipe" title="Vista swipe" aria-pressed={activeView !== 'listado'} onClick={() => update({ view: 'swipe' })}><Layers aria-hidden="true"/></Button><Button size="icon" variant={activeView === 'listado' ? 'default' : 'outline'} aria-label="Vista listado" title="Vista listado" aria-pressed={activeView === 'listado'} onClick={() => update({ view: 'listado' })}><List aria-hidden="true"/></Button></div></div>}{!ready || (user && myRequests.isPending) ? <p role="status">Comprobando tus solicitudes…</p> : user && myRequests.isError ? <div role="alert"><p>No pudimos comprobar tus solicitudes.</p><Button variant="outline" onClick={() => void myRequests.refetch()}>Volver a intentar</Button></div> : !items.length ? <div className="empty-state"><Mountain size={40} aria-hidden="true"/><h2>No hay planes con estos filtros.</h2><Button onClick={clearFilters}>Limpiar filtros</Button></div> : activeView === 'listado' ? <MeetupList canUndo={passed.length > 0} onUndo={() => setPassed(previous => recoverPassed(previous))} items={items} excluded={[...passed, ...requested]} onPass={item => setPassed(previous => [...previous, item.id])} onJoin={item => open(item, true)} onDetail={item => open(item, false)}/> : <MeetupSwipe items={items} excluded={[...passed, ...requested]} canUndo={passed.length > 0} onPass={item => setPassed(previous => [...previous, item.id])} onUndo={() => setPassed(previous => recoverPassed(previous))} onJoin={item => open(item, true)} onDetail={item => open(item, false)}/>}</section>{detail && <MeetupDetail key={detail.id} meetup={detail} joinInitially={join} onClose={() => setDetail(null)} onRequested={() => { setSentRequests(previous => ({ userId: user?.id, ids: [...(previous.userId === user?.id ? previous.ids : []), detail.id] })); void queryClient.invalidateQueries({ queryKey: ['discovery-requests', user?.id] }); }} onDecline={() => setPassed(previous => previous.includes(detail.id) ? previous : [...previous, detail.id])}/>}</main>;
}
