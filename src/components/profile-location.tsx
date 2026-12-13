import { useRef, useState } from 'react';
import { ChevronDown, LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MADRID_ZONES } from '@/lib/meetups';
import { locationErrorMessage, suggestedProfileZone } from '@/lib/profile-location';

export function ProfileLocation({ initialZone, onZoneChange }: { initialZone: string; onZoneChange: (zone: string) => void }) {
  const [zone, setZone] = useState(initialZone);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef(0);
  function locate() {
    if (!navigator.geolocation) { setMessage('Tu navegador no permite obtener la ubicación. Elige tu zona manualmente.'); return; }
    const current = ++request.current;
    setLocating(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(position => {
      if (current !== request.current) return;
      const next = suggestedProfileZone({ lat: position.coords.latitude, lng: position.coords.longitude });
      setLocating(false);
      if (!next) { setMessage('No pudimos identificar una zona. Elígela manualmente.'); return; }
      setZone(next);
      onZoneChange(next);
      setMessage(`Zona sugerida: ${next}. Es aproximada; puedes cambiarla antes de guardar.`);
    }, error => {
      if (current !== request.current) return;
      setLocating(false);
      setMessage(locationErrorMessage(error.code));
    }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 });
  }
  return <div className="profile-location-control">
    <label htmlFor="profile-zone">¿De qué zona de Madrid eres?</label>
    <span className="form-select-control"><select id="profile-zone" name="zone" value={zone} aria-describedby="profile-location-privacy profile-location-status" onChange={event => {
      request.current++;
      setLocating(false);
      setMessage('');
      setZone(event.target.value);
      onZoneChange(event.target.value);
    }}><option value="">Sin indicar</option>{MADRID_ZONES.map(item => <option key={item} value={item}>{item}</option>)}</select><ChevronDown aria-hidden="true"/></span>
    <Button type="button" variant="outline" disabled={locating} onClick={locate}><LocateFixed aria-hidden="true"/>{locating ? 'Buscando ubicación…' : 'Usar mi ubicación'}</Button>
    <p id="profile-location-privacy">Solo se guardará tu zona al guardar el perfil, nunca tu posición exacta.</p>
    <p id="profile-location-status" role="status" aria-live="polite">{message}</p>
  </div>;
}