import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { gearSuggestions } from '@/lib/meetups';

/** Suggested gear as toggle tags; the chosen ones travel in the form as `gear`. */
export function GearPicker({ sport, defaultValue = [] }: { sport: string; defaultValue?: readonly string[] }) {
  const [picked, setPicked] = useState<string[]>([...defaultValue]);
  const options = gearSuggestions(sport);
  return <fieldset className="gear-picker wide"><legend>Material recomendado</legend><p>Toca lo que conviene llevar. Será la lista de comprobación de quien se apunte.</p>
    <div className="gear-tags">{options.map(tag => { const on = picked.includes(tag); return <button key={tag} type="button" aria-pressed={on} className={on ? 'gear-tag gear-tag-on' : 'gear-tag'} onClick={() => setPicked(list => on ? list.filter(item => item !== tag) : [...list, tag])}>{on ? <Check aria-hidden="true"/> : <Plus aria-hidden="true"/>}{tag}</button>; })}</div>
    {picked.filter(tag => options.includes(tag)).map(tag => <input key={tag} type="hidden" name="gear" value={tag}/>)}
  </fieldset>;
}
