import { useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { detectProfileLocality, locationErrorMessage } from '@/lib/profile-location';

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
    navigator.geolocation.getCurrentPosition(async position => {
      if (current !== request.current) return;
      try {
        const next = await detectProfileLocality({ lat: position.coords.latitude, lng: position.coords.longitude });
        if (current !== request.current) return;
        if (!next) { setMessage('No pudimos identificar tu barrio o municipio. Puedes escribirlo manualmente.'); return; }
        setZone(next);
        onZoneChange(next);
        setMessage(`Ubicación sugerida: ${next}. Puedes corregirla antes de guardar.`);
      } catch {
        if (current === request.current) setMessage('No pudimos identificar tu barrio o municipio. Vuelve a intentarlo o escríbelo manualmente.');
      } finally {
        if (current === request.current) setLocating(false);
      }
    }, error => {
      if (current !== request.current) return;
      setLocating(false);
      setMessage(locationErrorMessage(error.code));
    }, { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 });
  }
  return <div className="profile-location-control">
    <label htmlFor="profile-zone">Tu barrio o municipio</label>
    <input id="profile-zone" name="zone" type="text" value={zone} maxLength={60} placeholder="Barrio en Madrid o municipio" autoComplete="address-level3" aria-describedby="profile-location-privacy profile-location-status" onChange={event => {
      request.current++;
      setLocating(false);
      setMessage('');
      setZone(event.target.value);
      onZoneChange(event.target.value);
    }}/>
    <Button type="button" variant="outline" disabled={locating} onClick={locate}><LocateFixed aria-hidden="true"/>{locating ? 'Buscando ubicación…' : 'Usar mi ubicación'}</Button>
    <p id="profile-location-privacy">Al usar tu ubicación, BigDataCloud consulta tu posición para identificar el barrio o municipio. En tu perfil solo se guarda ese nombre, nunca calles ni coordenadas.</p>
    <p id="profile-location-status" role="status" aria-live="polite">{message}</p>
  </div>;
}