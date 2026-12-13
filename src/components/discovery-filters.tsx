import { useEffect, useId, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, ChevronDown, MapPin, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { placeSuggestions, type Meetup } from '@/lib/meetups';

const DAY_TAGS = [{ value: 'hoy', label: 'Hoy' }, { value: 'finde', label: 'Este finde' }] as const;
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Day filter: a calendar for one exact day plus the quick tags. The value is 'todos', 'hoy', 'finde' or yyyy-mm-dd. */
export function DayFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState<Date>();
  useEffect(() => { const start = new Date(); start.setHours(0, 0, 0, 0); setToday(start); }, []);
  const selected = isDate(value) ? new Date(`${value}T12:00:00`) : undefined;
  return <div className="filter-select filter-day"><label htmlFor={id}>Día</label><div className="filter-day-row">
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button id={id} type="button" variant="outline" className="datetime-trigger filter-day-trigger" aria-label={selected ? `Día: ${format(selected, "d 'de' MMMM", { locale: es })}. Abrir calendario` : 'Abrir calendario'}><CalendarDays/><span>{selected ? format(selected, 'EEE d MMM', { locale: es }) : 'Elegir día'}</span><ChevronDown/></Button></PopoverTrigger>
      <PopoverContent align="start" className="plan-calendar-popover pointer-events-auto" aria-label="Calendario de quedadas">
        <Calendar mode="single" locale={es} selected={selected} onSelect={day => { onChange(day ? format(day, 'yyyy-MM-dd') : 'todos'); setOpen(false); }} disabled={today ? { before: today } : undefined} className="pointer-events-auto"/>
      </PopoverContent>
    </Popover>
    <div className="filter-day-tags" role="group" aria-label="Días rápidos">{DAY_TAGS.map(tag => <Button key={tag.value} type="button" variant={value === tag.value ? 'default' : 'outline'} aria-pressed={value === tag.value} onClick={() => onChange(value === tag.value ? 'todos' : tag.value)}>{tag.label}</Button>)}</div>
    {value !== 'todos' && <Button type="button" variant="ghost" size="icon" className="filter-clear" aria-label="Quitar filtro de día" onClick={() => onChange('todos')}><X/></Button>}
  </div></div>;
}

/** Start zone or meeting point: free text with suggestions taken from the published plans. */
export function PlaceFilter({ value, items, onChange }: { value: string; items: Pick<Meetup, 'location' | 'zone'>[]; onChange: (value: string) => void }) {
  const id = useId();
  const listId = `${id}-list`;
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  useEffect(() => { setText(value); }, [value]);
  const options = placeSuggestions(items, text).filter(option => option !== text);
  const shown = open && options.length > 0;
  function commit(next: string) { setText(next); onChange(next.trim()); setActive(-1); }
  return <div className="filter-select filter-place"><label htmlFor={id}>Zona de salida</label><div className="filter-place-field">
    <MapPin aria-hidden="true"/>
    <input id={id} type="text" role="combobox" autoComplete="off" maxLength={80} placeholder="Zona o punto de salida" value={text} aria-expanded={shown} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
      onChange={event => { commit(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={event => {
        if (event.key === 'Escape') { setOpen(false); return; }
        if (!shown) { if (event.key === 'ArrowDown') setOpen(true); return; }
        if (event.key === 'ArrowDown') { event.preventDefault(); setActive(index => (index + 1) % options.length); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => (index <= 0 ? options.length : index) - 1); }
        else if (event.key === 'Enter' && active >= 0) { event.preventDefault(); const option = options[active]; if (option) { commit(option); setOpen(false); } }
      }}/>
    {text && <button type="button" className="filter-place-clear" aria-label="Quitar zona de salida" onMouseDown={event => event.preventDefault()} onClick={() => commit('')}><X/></button>}
    {shown && <ul id={listId} role="listbox" aria-label="Sugerencias de salida" className="filter-place-list">{options.map((option, index) => <li key={option} id={`${listId}-${index}`} role="option" aria-selected={index === active} onMouseDown={event => event.preventDefault()} onClick={() => { commit(option); setOpen(false); }}>{option}</li>)}</ul>}
  </div></div>;
}
