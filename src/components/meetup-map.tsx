import { MapPin, ArrowUpRight } from 'lucide-react';
import { wikilocEmbedUrl } from '@/lib/wikiloc';
import { RoutePreview } from './route-preview';

export function MeetupMap({ routeUrl }: { routeUrl: string | null | undefined }) {
  if (!routeUrl) return null;
  const wikiloc = Boolean(wikilocEmbedUrl(routeUrl));
  return <section className="meetup-map" aria-label="Recorrido de la ruta">
    {wikiloc && <h3><MapPin aria-hidden="true"/>Mapa de la ruta</h3>}
    <a className="route-link" href={routeUrl} target="_blank" rel="noreferrer">{wikiloc ? 'Ver ruta en Wikiloc' : 'Ver ruta'} <ArrowUpRight size={14} aria-hidden="true"/></a>
    {wikiloc && <RoutePreview url={routeUrl}/>}
  </section>;
}