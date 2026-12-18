import { AuthLink } from '@/components/auth-link';
import { responsiveImage } from '@/lib/responsive-image';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ArrowUpRight, ChevronDown, LogOut, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRitmoSession } from '@/components/ritmo-session';
import { saveProfile, deleteAccount } from '@/lib/meetups.functions';
import { TREK_PACES, dateLabel, paceLabel, profileSchema } from '@/lib/meetups';
import { supabase } from '@/integrations/supabase/client';
import { pageMeta } from '@/lib/page-meta';
import { canDeleteAccount, hasProfileChanges } from '@/lib/profile-actions';
import { ProfilePhoto } from '@/components/profile-photo';
import { ProfileReviews } from '@/components/trust-controls';
import { meetupImage } from '@/lib/meetup-images';
import { ProfileLocation } from '@/components/profile-location';

export const Route = createFileRoute('/perfil')({ head: () => pageMeta('Mi perfil deportivo', 'Tu ritmo, tus rutas y tus próximos encuentros en troop.'), component: Profile });

function snapshot(form: HTMLFormElement) {
  return Object.fromEntries([...new FormData(form).entries()].map(([key, value]) => [key, String(value)]));
}

function RouteHistory({ userId }: { userId: string }) {
  const { data, isPending } = useQuery({
    queryKey: ['route-history', userId],
    queryFn: async () => {
      const [past, accepted] = await Promise.all([
        supabase.from('meetups').select('*').lt('starts_at', new Date().toISOString()).neq('status', 'cancelada').order('starts_at', { ascending: false }).limit(100),
        supabase.from('requests').select('meetup_id').eq('profile_id', userId).eq('status', 'aceptada').limit(200),
      ]);
      if (past.error || accepted.error) throw new Error('No pudimos cargar tu histórico');
      const joined = new Set(accepted.data.map(row => row.meetup_id));
      return past.data.filter(item => item.organizer_id === userId || joined.has(item.id));
    },
  });
  const routes = data ?? [];
  const km = routes.reduce((sum, item) => sum + Number(item.distance), 0);
  return <section className="route-history"><h2>Histórico de rutas</h2>
    {isPending ? <p>Cargando tus rutas…</p> : routes.length === 0 ? <p className="text-muted-foreground">Todavía no tienes rutas en tu histórico. Aparecerán aquí cuando pase una quedada que organices o en la que te acepten.</p>
      : <><p className="route-history-total"><b>{routes.length}</b> {routes.length === 1 ? 'ruta' : 'rutas'} · <b>{Math.round(km * 10) / 10}</b> km compartidos</p>
        <ul>{routes.map(item => <li key={item.id}><img {...responsiveImage(meetupImage(item).url, 'thumb')} alt="" width={72} height={72} loading="lazy"/><div><b>{item.title}</b><span>{dateLabel(item.starts_at)} · {item.location}</span><span>{item.distance} km{item.sport === 'trekking' ? ` · ${item.elevation} m` : ` · ${paceLabel(item.pace)} min/km`} · {item.organizer_id === userId ? 'Organizaste' : 'Participaste'}</span></div></li>)}</ul></>}
  </section>;
}

function Profile() {
  const { user, profile, refresh } = useRitmoSession();
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [admin, setAdmin] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const saved = useRef<Record<string, string>>({});
  useEffect(() => { if (user) void supabase.rpc('is_admin').then(({ data }) => setAdmin(Boolean(data))); else setAdmin(false); }, [user?.id]);
  // The stored values are the form's first render; the save button shows once the form differs from them.
  useEffect(() => { if (form.current) { saved.current = snapshot(form.current); setDirty(false); } }, [profile?.id, user?.id]);
  const save = useServerFn(saveProfile); const saving = useMutation({ mutationFn: save });
  const remove = useServerFn(deleteAccount); const query = useQueryClient(); const navigate = useNavigate();
  if (!user) return <main className="page-content"><div className="eyebrow">TU PUNTO DE PARTIDA</div><h1>Tu ritmo cuenta.</h1><p>Entra para completar tu perfil y conocer a gente de tu nivel.</p><Button asChild><AuthLink>Entrar <ArrowUpRight/></AuthLink></Button></main>;
  return <main className="page-content"><div className="eyebrow">TU PUNTO DE PARTIDA</div><h1>{profile?.name ? `Hola, ${profile.name}.` : 'Vamos a conocernos.'}</h1><p>Un poco sobre ti, muchos caminos por delante.</p>
    {profile && <div className="profile-summary"><ProfilePhoto userId={user.id} path={profile.avatar_path} name={profile.name} onSaved={refresh}/><div><b>{profile.name}</b><p>{[profile.age !== null ? `${profile.age} años` : '', profile.pace !== null ? `${paceLabel(profile.pace)} min/km` : '', profile.last_km !== null ? `Última ruta: ${profile.last_km} km` : '', profile.last_elevation !== null ? `${profile.last_elevation} m de desnivel` : ''].filter(Boolean).join(' · ')}</p>{profile.zone && <p className="profile-zone"><MapPin size={13}/>{profile.zone}</p>}</div></div>}
    <form ref={form} key={profile?.id || 'new'} className="form-grid two-cols profile-form" onChange={event => setDirty(hasProfileChanges(saved.current, snapshot(event.currentTarget)))} onSubmit={async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      const result = profileSchema.safeParse({ name: f.get('name'), gender: f.get('gender'), age: f.get('age'), pace: f.get('pace'), last_km: f.get('last_km'), last_elevation: f.get('last_elevation'), bio: f.get('bio'), zone: f.get('zone'), trek_pace: f.get('trek_pace'), adult: f.get('adult') === 'on', terms: f.get('terms') === 'on' });
      if (!result.success) { toast.error('Revisa los datos que has indicado y acepta la edad y las condiciones.'); return; }
      setBusy(true);
      try { await saving.mutateAsync({ data: result.data }); await refresh(); toast.success('Tu perfil está listo.'); await navigate({ to: '/', search: { sport: 'todos', women: false, day: 'todos', pace: 'todos' } }); }
      catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo guardar'); }
      setBusy(false);
    }}>
      <label>Nombre<input name="name" required minLength={2} maxLength={80} defaultValue={profile?.name || ''}/></label>
      <label>Género declarado<span className="form-select-control"><select name="gender" defaultValue={profile?.gender || 'mujer'}><option value="mujer">Mujer</option><option value="hombre">Hombre</option><option value="otro">Otro</option></select><ChevronDown aria-hidden="true"/></span></label>
      <label>Edad · años (opcional)<input type="number" name="age" min={18} max={120} step={1} defaultValue={profile?.age ?? ''} placeholder="Tu edad"/></label>
      <ProfileLocation initialZone={profile?.zone || ''} onZoneChange={zone => { if (form.current) setDirty(hasProfileChanges(saved.current, { ...snapshot(form.current), zone })); }}/>
      <label>Ritmo running · min/km (opcional)<input type="number" name="pace" min={2} max={15} step="0.1" defaultValue={profile?.pace ?? ''} placeholder="Si practicas running"/></label>
      <label>Ritmo trekking (opcional)<span className="form-select-control"><select name="trek_pace" defaultValue={profile?.trek_pace ?? ''}><option value="">Sin especificar</option>{TREK_PACES.map(pace => <option key={pace.value} value={pace.value}>{pace.label}</option>)}</select><ChevronDown aria-hidden="true"/></span></label>
      <label>Última ruta · km (opcional)<input type="number" name="last_km" min={0} max={200} step="0.1" defaultValue={profile?.last_km ?? ''}/></label>
      <label>Desnivel de tu última ruta · m (opcional)<input type="number" name="last_elevation" min={0} max={10000} defaultValue={profile?.last_elevation ?? ''}/></label>
      <label className="wide">Sobre ti<textarea name="bio" maxLength={1000} defaultValue={profile?.bio || ''} placeholder="Qué te gusta hacer ahí fuera…"/></label>
      <label className="wide check-label"><input type="checkbox" name="adult" required defaultChecked={profile?.adult}/>Tengo 18 años o más.</label>
      <label className="wide check-label"><input type="checkbox" name="terms" required defaultChecked={Boolean(profile?.terms_at)}/>Acepto las condiciones y la política de privacidad.</label>
      {dirty && <Button disabled={busy}>{busy ? 'Guardando…' : 'Guardar mi perfil'}<ArrowUpRight/></Button>}
    </form>
    {profile && <><ProfileReviews id={user.id}/><RouteHistory userId={user.id}/></>}
    <div className="profile-actions">{admin && <Button variant="outline" asChild><Link to="/admin">Administración</Link></Button>}<Button variant="outline" onClick={async () => { await query.cancelQueries(); query.clear(); await supabase.auth.signOut(); await navigate({ to: '/auth', replace: true }); }}><LogOut/>Cerrar sesión</Button>{canDeleteAccount(user.id, profile?.id) && <Button variant="destructive" onClick={async () => { if (!window.confirm('¿Borrar tu cuenta, solicitudes y datos? Esta acción no se puede deshacer.')) return; try { await remove(); await supabase.auth.signOut(); await refresh(); await navigate({ to: '/' }); } catch (e) { toast.error(e instanceof Error ? e.message : 'No se pudo borrar'); } }}>Borrar cuenta</Button>}</div>
  </main>;
}
