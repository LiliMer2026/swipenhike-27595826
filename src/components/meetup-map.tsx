import { MapPin, ArrowUpRight } from 'lucide-react';
import { isWikilocAreaMap, wikilocEmbedUrl } from '@/lib/wikiloc';
import { RoutePreview } from './route-preview';

export function MeetupMap({ routeUrl }: { routeUrl: string | null | undefined }) {
  if (!routeUrl) return null;
  const wikiloc = Boolean(wikilocEmbedUrl(routeUrl));
  const area = isWikilocAreaMap(routeUrl);
  return <section className="meetup-map" aria-label="Recorrido de la ruta">
    {wikiloc && <h3><MapPin aria-hidden="true"/>Mapa de la ruta</h3>}
    <a className="route-link" href={routeUrl} target="_blank" rel="noreferrer">{area ? 'Ver mapa en Wikiloc' : wikiloc ? 'Ver ruta en Wikiloc' : 'Ver ruta'} <ArrowUpRight size={14} aria-hidden="true"/></a>
    {area && <p className="text-muted-foreground">Este enlace abre el mapa de la zona. Para mostrar el recorrido aquí, quien organiza debe añadir el enlace de una ruta concreta de Wikiloc.</p>}
    {wikiloc && <RoutePreview url={routeUrl}/>}
  </section>;
}