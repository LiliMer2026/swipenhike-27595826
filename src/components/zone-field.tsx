import { useId, useState } from 'react';
import { MapPin } from 'lucide-react';
import { MADRID_ZONES } from '@/lib/meetups';

const plain = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** Start zone as a text field with suggestions; it only accepts one of the known zones. */
export function ZoneField({ defaultValue = '' }: { defaultValue?: string }) {
  const id = useId(); const listId = `${id}-list`;
  const [text, setText] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = MADRID_ZONES.filter(zone => zone !== text && plain(zone).includes(plain(text)));
  const shown = open && options.length > 0;
  const exact = MADRID_ZONES.find(zone => plain(zone) === plain(text));
  function choose(zone: string) { setText(zone); setOpen(false); setActive(-1); }
  return <div className="form-field zone-field"><label htmlFor={id}>Zona de salida</label><div className="filter-place-field">
    <MapPin aria-hidden="true"/>
    <input id={id} name="zone" type="text" role="combobox" required autoComplete="off" maxLength={40} placeholder="Escribe y elige una zona" value={text} aria-expanded={shown} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
      onChange={event => { setText(event.target.value); setOpen(true); setActive(-1); event.target.setCustomValidity(''); }} onFocus={() => setOpen(true)}
      onBlur={event => { setOpen(false); if (exact) setText(exact); event.target.setCustomValidity(exact || !text ? '' : 'Elige una zona de la lista'); }}
      onKeyDown={event => {
        if (event.key === 'Escape') { setOpen(false); return; }
        if (!shown) { if (event.key === 'ArrowDown') setOpen(true); return; }
        if (event.key === 'ArrowDown') { event.preventDefault(); setActive(index => (index + 1) % options.length); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => (index <= 0 ? options.length : index) - 1); }
        else if (event.key === 'Enter') { const zone = options[active >= 0 ? active : 0]; if (zone) { event.preventDefault(); event.currentTarget.setCustomValidity(''); choose(zone); } }
      }}/>
    {shown && <ul id={listId} role="listbox" aria-label="Zonas de salida" className="filter-place-list">{options.map((zone, index) => <li key={zone} id={`${listId}-${index}`} role="option" aria-selected={index === active} onMouseDown={event => event.preventDefault()} onClick={() => choose(zone)}>{zone}</li>)}</ul>}
  </div></div>;
}
