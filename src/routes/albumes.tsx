import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowUpRight, Images } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { pageMeta } from '@/lib/page-meta';
import mountain from '@/assets/guadarrama.asset.json';
import pine from '@/assets/album-pine.asset.json';
import lake from '@/assets/album-lake.asset.json';

const albums = [
  { month: 'Diciembre', photos: [{ url: mountain.url, caption: 'Sierra de Guadarrama' }, { url: lake.url, caption: 'Agua y granito' }] },
  { month: 'Noviembre', photos: [{ url: pine.url, caption: 'Caminos entre pinares' }] },
  { month: 'Octubre', photos: [{ url: lake.url, caption: 'Luz de otoño en la montaña' }] },
];
export const Route = createFileRoute('/albumes')({
  head: () => pageMeta('Álbumes', 'Recuerdos de caminos compartidos en Swipe & Hike, organizados por mes.'),
  component: Albums,
});
function Albums() {
  const [active, setActive] = useState<number | null>(null);
  const album = active === null ? undefined : albums[active];
  return <main className="page-content album-page"><div className="eyebrow">CAMINOS QUE SE QUEDAN CONTIGO</div><div className="album-heading"><h1>Álbumes · 2026</h1><Images/></div><div className="album-stack">{albums.map((item, index) => <Button variant="ghost" className="album-cover" key={item.month} onClick={() => setActive(index)} aria-label={`Abrir álbum de ${item.month}`}><img src={item.photos[0]?.url} alt={`Álbum de ${item.month}`}/><span className="card-shade"/><span className="album-badge">Ejemplo · {item.photos.length} {item.photos.length === 1 ? 'foto' : 'fotos'}</span><ArrowUpRight className="album-arrow"/><span className="album-month">{item.month}</span></Button>)}</div><p>Álbumes de ejemplo, sin fotografías de quedadas reales todavía.</p>{album && <Dialog open onOpenChange={open => { if (!open) setActive(null); }}><DialogContent className="album-dialog"><DialogTitle>{album.month} · 2026</DialogTitle><DialogDescription>Álbum de ejemplo · {album.photos.length} fotos</DialogDescription><div className="album-photos">{album.photos.map(photo => <figure key={photo.url}><img src={photo.url} alt={photo.caption}/><figcaption>{photo.caption}</figcaption></figure>)}</div></DialogContent></Dialog>}</main>;
}