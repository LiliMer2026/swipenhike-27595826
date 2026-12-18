import { Button } from '@/components/ui/button';
import { FilterSelect } from '@/components/filter-select';
import { DayFilter, PlaceFilter } from '@/components/discovery-filters';
import { NEAR_OPTIONS, PACE_LEVELS, RANGE_FILTERS, type Meetup, type filtersSchema } from '@/lib/meetups';
import type { z } from 'zod';

type Filters = z.infer<typeof filtersSchema>;

/** The expanded Discover filters. Loaded only when the panel is opened, so the calendar and selects stay out of the first load. */
export default function DiscoveryFilterPanel({ filters, meetups, located, update, locate, onClear, onApply }: {
  filters: Filters; meetups: Meetup[]; located: boolean;
  update: (next: Partial<Filters>) => void; locate: () => void; onClear: () => void; onApply: () => void;
}) {
  return <div className="expanded-filters">
<DayFilter value={filters.day} onChange={day => update({ day })}/>
<PlaceFilter value={filters.location ?? ''} items={meetups} onChange={location => update({ location, zone: 'todos' })}/>
<FilterSelect label="Distancia de ti" value={filters.near} onChange={near => { update({ near }); if (near !== 'todos' && !located) locate(); }} options={[{ value:'todos',label:'Cualquier distancia' }, ...NEAR_OPTIONS]}/>
<FilterSelect label="Kilómetros" value={filters.km} onChange={km => update({ km })} options={[{ value:'todos',label:'Cualquier distancia' }, ...RANGE_FILTERS.km.map(({ value, label }) => ({ value, label }))]}/>
<FilterSelect label="Desnivel" value={filters.climb} onChange={climb => update({ climb })} options={[{ value:'todos',label:'Cualquier desnivel' }, ...RANGE_FILTERS.climb.map(({ value, label }) => ({ value, label }))]}/>
<FilterSelect label="Duración" value={filters.time} onChange={time => update({ time })} options={[{ value:'todos',label:'Cualquier duración' }, ...RANGE_FILTERS.time.map(({ value, label }) => ({ value, label }))]}/>
<FilterSelect label="Ritmo" value={PACE_LEVELS.some(level => level.value === filters.pace) ? filters.pace : 'todos'} onChange={pace=>update({pace})} options={[{value:'todos',label:'Todos los ritmos'},...PACE_LEVELS]}/>
<div className="filters-actions"><Button variant="ghost" onClick={onClear}>Limpiar filtros</Button><Button onClick={onApply}>Aplicar</Button></div>{filters.near !== 'todos' && <p className="filters-note" role="status">{located ? 'Distancia aproximada en línea recta hasta el punto o la zona de salida. Tu ubicación no se guarda.' : <>Para filtrar por distancia necesitamos tu ubicación. <button type="button" onClick={locate}>Usar mi ubicación</button></>}</p>}</div>;
}
