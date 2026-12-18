import { useMemo, useState } from 'react';
import { responsiveImage } from '@/lib/responsive-image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { timeLabel, type Meetup } from '@/lib/meetups';
import { meetupImage } from '@/lib/meetup-images';
import { madridDay, monthCells } from '@/lib/plan-calendar';

const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export function PlansCalendar({ plans }: { plans: Meetup[] }) {
  const byDay = useMemo(() => { const map = new Map<string, Meetup[]>(); for (const plan of plans) { const day = madridDay(plan.starts_at); map.set(day, [...(map.get(day) ?? []), plan]); } return map; }, [plans]);
  const firstDay = plans[0] ? madridDay(plans[0].starts_at) : madridDay(new Date());
  const [month, setMonth] = useState(firstDay.slice(0, 7));
  const [selected, setSelected] = useState(plans[0] ? firstDay : '');
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  const move = (step: number) => { const date = new Date(Date.UTC(year, monthNumber - 1 + step, 1)); setMonth(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`); };
  const title = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
  const today = madridDay(new Date());
  const dayPlans = byDay.get(selected) ?? [];
  return <section className="plans-calendar" aria-label="Calendario de próximos planes">
    <div className="plans-calendar-head"><h2>{title.charAt(0).toUpperCase() + title.slice(1)}</h2><div><Button variant="outline" size="icon" aria-label="Mes anterior" onClick={() => move(-1)}><ChevronLeft/></Button><Button variant="outline" size="icon" aria-label="Mes siguiente" onClick={() => move(1)}><ChevronRight/></Button></div></div>
    <div className="plans-calendar-grid">{weekdays.map(day => <span className="plans-weekday" key={day}>{day}</span>)}
      {monthCells(year, monthNumber).map((day, index) => {
        if (!day) return <span key={`pad-${index}`}/>;
        const items = byDay.get(day); const first = items?.[0]; const number = Number(day.slice(8));
        if (!first) return <span key={day} className={`plans-day${day === today ? ' is-today' : ''}`}>{number}</span>;
        return <button type="button" key={day} className={`plans-day has-plan${day === selected ? ' is-selected' : ''}`} aria-pressed={day === selected} aria-label={`${number} · ${items.map(item => item.title).join(', ')}`} onClick={() => setSelected(day)}><img {...responsiveImage(meetupImage(first).url, 'thumb')} alt="" width={90} height={90} loading="lazy"/><b>{number}</b>{items.length > 1 && <small>+{items.length - 1}</small>}</button>;
      })}</div>
    {plans.length === 0 ? <p className="plans-calendar-note">Todavía no tienes planes previstos. Cuando pidas unirte u organices uno, aparecerá aquí con su foto.</p>
      : dayPlans.length ? <div className="plans-day-list">{dayPlans.map(plan => <article key={plan.id}><img {...responsiveImage(meetupImage(plan).url, 'thumb')} alt="" width={64} height={64} loading="lazy"/><div><b>{plan.title}</b><span>{timeLabel(plan.starts_at)} · {plan.location}</span></div></article>)}</div>
      : <p className="plans-calendar-note">Toca un día con foto para ver el plan.</p>}
  </section>;
}
