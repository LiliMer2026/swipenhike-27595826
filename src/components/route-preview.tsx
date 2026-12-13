import { wikilocEmbedUrl } from '@/lib/wikiloc';

/** Wikiloc's map for a trail link; renders nothing for other links. */
export function RoutePreview({ url, className = '' }: { url: string | null | undefined; className?: string }) {
  const src = wikilocEmbedUrl(url);
  if (!src) return null;
  return <figure className={`route-preview ${className}`.trim()}><iframe src={src} title="Mapa de la ruta en Wikiloc" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups"/><figcaption>Vista previa del mapa en Wikiloc. Si no carga, <a href={url ?? src} target="_blank" rel="noreferrer">abre la ruta en Wikiloc</a>.</figcaption></figure>;
}
