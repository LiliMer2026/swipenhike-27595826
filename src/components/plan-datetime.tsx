import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, ChevronDown, Clock3, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function PlanDateTime({initialValue}:{initialValue?:string}={}) {
  const [date, setDate] = useState<Date>();
  const [today, setToday] = useState<Date>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [time, setTime] = useState('');
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  useEffect(() => { const value = new Date(); value.setHours(0, 0, 0, 0); setToday(value); if(initialValue){const initial=new Date(initialValue);setDate(initial);setTime(format(initial,'HH:mm'));setHour(initial.getHours());setMinute(initial.getMinutes());} }, [initialValue]);
  const timeValue = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  return <fieldset className="plan-datetime"><legend>Fecha y hora</legend>
    <input data-testid="plan-start" type="hidden" name="starts_at" value={date && time ? `${format(date, 'yyyy-MM-dd')}T${time}` : ''}/>
    <div className="datetime-triggers">
      <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
        <PopoverTrigger asChild><Button type="button" variant="outline" className="datetime-trigger" aria-label="Abrir calendario"><CalendarDays/><span>{date ? format(date, 'd MMM yyyy', { locale: es }) : 'Elegir fecha'}</span><ChevronDown/></Button></PopoverTrigger>
        <PopoverContent align="start" className="plan-calendar-popover pointer-events-auto" aria-label="Calendario del plan">
          <div className="datetime-popover-heading"><CalendarDays/><div><b>Elige tu próximo día</b><p>Un buen plan empieza aquí.</p></div></div>
          <Calendar mode="single" locale={es} selected={date} onSelect={value => { if (value) { setDate(value); setCalendarOpen(false); } }} disabled={today ? { before: today } : undefined} className="pointer-events-auto"/>
        </PopoverContent>
      </Popover>
      <Popover open={timeOpen} onOpenChange={setTimeOpen}>
        <PopoverTrigger asChild><Button type="button" variant="outline" className="datetime-trigger" aria-label="Abrir selector de hora"><Clock3/><span>{time || 'Elegir hora'}</span><ChevronDown/></Button></PopoverTrigger>
        <PopoverContent align="end" className="plan-time-popover pointer-events-auto" aria-label="Hora del plan">
          <div className="datetime-popover-heading"><Clock3/><div><b>¿A qué hora salimos?</b><p>Formato de 24 horas.</p></div></div>
          <div className="time-wheels">
            <div className="time-wheel"><span>Horas</span><Button type="button" variant="ghost" size="icon" aria-label="Aumentar hora" onClick={() => setHour(value => (value + 1) % 24)}><Plus/></Button><input aria-label="Horas" type="number" min={0} max={23} value={hour} onChange={event => setHour(Math.min(23, Math.max(0, Number(event.target.value))))}/><Button type="button" variant="ghost" size="icon" aria-label="Disminuir hora" onClick={() => setHour(value => (value + 23) % 24)}><Minus/></Button></div>
            <span className="time-colon">:</span>
            <div className="time-wheel"><span>Minutos</span><Button type="button" variant="ghost" size="icon" aria-label="Aumentar minutos" onClick={() => setMinute(value => (value + 1) % 60)}><Plus/></Button><input aria-label="Minutos" type="number" min={0} max={59} value={minute} onChange={event => setMinute(Math.min(59, Math.max(0, Number(event.target.value))))}/><Button type="button" variant="ghost" size="icon" aria-label="Disminuir minutos" onClick={() => setMinute(value => (value + 59) % 60)}><Minus/></Button></div>
          </div>
          <div className="minute-shortcuts">{[0,15,30,45].map(value => <Button type="button" key={value} variant={minute === value ? 'default' : 'outline'} aria-label={`Minutos ${String(value).padStart(2, '0')}`} onClick={() => setMinute(value)}>:{String(value).padStart(2, '0')}</Button>)}</div>
          <Button type="button" className="confirm-time" onClick={() => { setTime(timeValue); setTimeOpen(false); }}>Confirmar hora · {timeValue}</Button>
        </PopoverContent>
      </Popover>
    </div>
  </fieldset>;
}