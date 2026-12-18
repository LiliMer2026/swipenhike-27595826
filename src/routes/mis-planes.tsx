import { AuthLink } from '@/components/auth-link';
import { responsiveImage } from '@/lib/responsive-image';
import { createFileRoute,Link } from '@tanstack/react-router';
import { useEffect,useState,type ReactNode } from 'react';
import { ArrowUpRight,Check,Clock,Hourglass,LogOut,Trash2,Undo2,X,Pencil,Ellipsis,Link2,UserPlus } from 'lucide-react';
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { archiveMeetup,leaveMeetup,removeRequest } from '@/lib/meetups.functions';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useRitmoSession } from '@/components/ritmo-session';
import { supabase } from '@/integrations/supabase/client';
import { canLeaveRequest,canRemoveRequest,dateLabel,transportLabel,type Meetup } from '@/lib/meetups';
import { PlansCalendar } from '@/components/plans-calendar';
import { planStage,upcomingPlans,type PlanStage } from '@/lib/plan-calendar';
import { pageMeta } from '@/lib/page-meta';
import type { Database } from '@/integrations/supabase/types';
import { Feedback,PublicProfile,CompanionReview } from '@/components/trust-controls';
import { PlanMemories } from '@/components/meetup-memories';
import { copyMeetupLink } from '@/components/share-meetup';
import { MeetupDetail } from '@/components/meetup-detail';
import { EditMeetup } from '@/components/edit-meetup';
import { InvitePeople } from '@/components/invite-people';
import { canInvite } from '@/lib/invitations';
import { listInvitations,respondInvitation } from '@/lib/invitations.functions';
import { DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Accordion,AccordionItem,AccordionTrigger,AccordionContent } from '@/components/ui/accordion';
import { meetupImage } from '@/lib/meetup-images';
type Request=Database['public']['Tables']['requests']['Row'];
export const Route=createFileRoute('/mis-planes')({head:()=>pageMeta('Mis planes','Consulta tus solicitudes y organiza tus quedadas de troop.'),component:Plans});
const STAGES:{stage:PlanStage;title:string;badge:string}[]=[{stage:'proxima',title:'Próximas',badge:'Próxima'},{stage:'terminada',title:'Terminadas',badge:'Terminada'},{stage:'cancelada',title:'Canceladas',badge:'Cancelada'}];
const REQUEST_STATUS:Record<string,string>={pendiente:'Pendiente',aceptada:'Aceptada',rechazada:'Rechazada',espera:'Lista de espera',cancelada:'Retirada'};
function StatusPill({status}:{status:string}){const Icon=status==='aceptada'?Check:status==='rechazada'?X:status==='espera'?Hourglass:status==='cancelada'?Undo2:Clock;return <span className={`request-pill request-pill-${status}`}><Icon aria-hidden="true"/>{REQUEST_STATUS[status]??status}</span>;}
/** One plan = one card: everything inside it (actions, requests) belongs to that plan. */
function PlanCard({plan,badge,stage,tone,children,onDetail}:{plan:Meetup;badge:ReactNode;stage:PlanStage;tone?:string;children?:ReactNode;onDetail:(plan:Meetup)=>void}){
  return <article className={`plan-card plan-card-${stage}${tone?` plan-card-tone-${tone}`:''}`} aria-label={plan.title}>
    <div className="plan-card-head"><button type="button" className="plan-card-open" aria-label={`Ver detalle de ${plan.title}`} onClick={()=>onDetail(plan)}/><div className="plan-card-cover-badge">{typeof badge==='string'?<span className={`plan-badge plan-badge-${stage}`}>{badge}</span>:badge}</div><div className="plan-card-cover"><img {...responsiveImage(meetupImage(plan).url, 'list')} width={640} height={360} loading="lazy" alt=""/></div>
      <div className="plan-card-copy"><p className="plan-card-date">{dateLabel(plan.starts_at)}</p><h3>{plan.title}</h3><p>{plan.location}</p><p className="plan-card-sport">{plan.sport==='running'?'Running':'Trekking'} · {plan.distance} km</p></div></div>
    {children}
  </article>;
}
function Plans(){
  const {user}=useRitmoSession();
  const [detail,setDetail]=useState<Meetup|null>(null);const [editing,setEditing]=useState<Meetup|null>(null);const [inviting,setInviting]=useState<Meetup|null>(null);const [accepting,setAccepting]=useState<{id:string;meetup:Meetup}|null>(null);
  const [plans,setPlans]=useState<Meetup[]>([]);const [requests,setRequests]=useState<Request[]>([]);const [links,setLinks]=useState<Record<string,string>>({});const [names,setNames]=useState<Record<string,string>>({});const [photos,setPhotos]=useState<Record<string,string>>({});const [positions,setPositions]=useState<Record<string,number>>({});
  const [tab,setTab]=useState<'solicitudes'|'organizo'|'invitaciones'>('solicitudes');const [sport,setSport]=useState('todos');const [loading,setLoading]=useState(true);
  async function load(){
    if(!user)return;setLoading(true);
    const [p,r,l]=await Promise.all([supabase.from('meetups').select('*').order('starts_at').limit(100),supabase.from('requests').select('*').order('created_at',{ascending:false}).limit(100),supabase.from('meetup_links').select('*').limit(100)]);
    if(p.error||r.error)toast.error('No pudimos cargar tus planes.');
    const people=[...new Set((r.data||[]).map(v=>v.profile_id).filter(id=>id!==user.id))];
    const {data:profiles}=people.length?await supabase.from('profiles').select('id,name,avatar_path').in('id',people):{data:[]};
    setNames(Object.fromEntries((profiles||[]).map(v=>[v.id,v.name])));
    const paths=(profiles||[]).flatMap(v=>v.avatar_path?[v.avatar_path]:[]);
    const {data:signed}=paths.length?await supabase.storage.from('profile-photos').createSignedUrls(paths,3600):{data:[]};
    setPhotos(Object.fromEntries((profiles||[]).map(v=>[v.id,signed?.find(item=>item.path===v.avatar_path)?.signedUrl??''])));
    const waits=await Promise.all((r.data||[]).filter(v=>v.profile_id===user.id&&v.status==='espera').map(async v=>{const {data:place}=await supabase.rpc('waitlist_position',{p_meetup:v.meetup_id});return [v.meetup_id,place??0] as const;}));setPositions(Object.fromEntries(waits));
    setPlans(p.data||[]);setRequests(r.data||[]);setLinks(Object.fromEntries((l.data||[]).map(v=>[v.meetup_id,v.whatsapp_url])));setLoading(false);void client.invalidateQueries({queryKey:['plan-attendees']});
  }
  useEffect(()=>{void load();},[user?.id]);
  const client=useQueryClient();
  const fetchInvitations=useServerFn(listInvitations);
  const invitations=useQuery({queryKey:['invitations',user?.id],queryFn:()=>fetchInvitations(),enabled:Boolean(user)});
  const respond=useServerFn(respondInvitation);
  const responding=useMutation({mutationFn:respond,onSuccess:async()=>{await client.invalidateQueries({queryKey:['invitations']});},onError:error=>{toast.error(error instanceof Error?error.message:'No pudimos responder a la invitación.');}});
  const archive=useServerFn(archiveMeetup);
  const archiving=useMutation({mutationFn:archive,onSuccess:async()=>{toast.success('Quedada quitada de tu lista.');await load();},onError:error=>toast.error(error instanceof Error?error.message:'No se pudo quitar.')});
  const leave=useServerFn(leaveMeetup);
  const leaving=useMutation({mutationFn:leave,onSuccess:async()=>{toast.success('Solicitud retirada.');await load();},onError:error=>{toast.error(error instanceof Error?error.message:'No se pudo retirar.');}});
  const remove=useServerFn(removeRequest);
  const removing=useMutation({mutationFn:remove,onSuccess:async()=>{toast.success('Solicitud eliminada.');await load();},onError:error=>{toast.error(error instanceof Error?error.message:'No se pudo eliminar.');}});
  if(!user)return <main className="page-content"><div className="eyebrow">CAMINOS POR COMPARTIR</div><h1>Tu próxima historia empieza aquí.</h1><p>Entra para ver tus solicitudes y gestionar tus quedadas.</p><Button asChild><AuthLink>Entrar <ArrowUpRight/></AuthLink></Button></main>;
  const now=Date.now();
  const allOwned=plans.filter(p=>p.organizer_id===user.id&&!p.organizer_archived_at);
  const owned=allOwned.filter(p=>sport==='todos'||p.sport===sport);
  const mine=requests.filter(r=>r.profile_id===user.id&&!r.dismissed_at);
  const going=new Set(mine.filter(r=>r.status==='pendiente'||r.status==='aceptada').map(r=>r.meetup_id));
  const upcoming=upcomingPlans(plans.filter(p=>(p.organizer_id===user.id&&!p.organizer_archived_at)||going.has(p.id)));
  const update=async(id:string,status:string)=>{const {error}=await supabase.from('meetups').update({status}).eq('id',id);if(error)toast.error('No se pudo actualizar');else await load();};
  const requestsTab=mine.length===0
    ?<div className="empty-state"><h3>Todavía no has pedido unirte a ningún plan.</h3><Button asChild><Link to="/">Descubrir quedadas <ArrowUpRight/></Link></Button></div>
    :STAGES.map(({stage,title,badge})=>{
      const rows=mine.flatMap(r=>{const p=plans.find(plan=>plan.id===r.meetup_id);return p&&planStage(p,now)===stage?[{r,p}]:[];});
      if(!rows.length)return null;
      return <section key={stage} className="plan-group" aria-label={`Solicitudes · ${title}`}><h2>{title}<span>{rows.length}</span></h2>
        {rows.map(({r,p})=><PlanCard onDetail={setDetail} key={r.id} plan={p} stage={stage} tone={r.status} badge={<StatusPill status={r.status}/>}>
          <div className="plan-request-organizer"><span className="avatar" aria-hidden="true">{p.organizer_name.slice(0,1)}</span><div><span>Organiza</span>{p.organizer_id?<PublicProfile id={p.organizer_id} label={p.organizer_name}/>:<b>{p.organizer_name}</b>}</div></div>
          <div className="plan-card-foot plan-request-foot"><p>{r.status==='espera'?(stage==='proxima'?`El grupo está completo.${positions[p.id]?` Eres la n.º ${positions[p.id]} en la lista de espera.`:''} Si alguien deja su plaza, tu solicitud pasará a quien organiza.`:'Te quedaste en la lista de espera.'):r.status==='cancelada'?'Retiraste tu solicitud.':r.status==='pendiente'?(stage==='proxima'?'Quien organiza todavía no ha respondido a tu solicitud.':'Tu solicitud se quedó sin respuesta.'):r.status==='aceptada'?(stage==='proxima'?'Tienes plaza en esta quedada.':stage==='terminada'?'Fuiste a esta quedada.':'La quedada se canceló.'):'Quien organiza no aceptó tu solicitud.'}</p>
            {stage==='proxima'&&r.status==='aceptada'&&links[p.id]&&<Button asChild size="sm"><a href={links[p.id]} target="_blank" rel="noreferrer">Abrir grupo de WhatsApp <ArrowUpRight/></a></Button>}
            {p.status==='realizada'&&r.status==='aceptada'&&<Feedback meetup={p} requestId={r.id} meetupId={p.id} organizerId={p.organizer_id}/>}
            {canInvite(p,user.id,r.status,now)&&<Button size="sm" variant="outline" onClick={()=>setInviting(p)}><UserPlus/>Invitar</Button>}
            {canLeaveRequest(r.status,stage)&&<Button size="sm" variant="outline" disabled={leaving.isPending} onClick={()=>{if(window.confirm(r.status==='aceptada'?'¿Dejar tu plaza en esta quedada? No podrás volver a pedirla.':'¿Retirar tu solicitud? No podrás volver a pedir unirte a esta quedada.'))leaving.mutate({data:{id:r.id}});}}><LogOut/>{r.status==='aceptada'?'Dejar mi plaza':r.status==='espera'?'Salir de la lista de espera':'Retirar solicitud'}</Button>}
            {canRemoveRequest(r.status,stage)&&<Button size="sm" variant="outline" disabled={removing.isPending} onClick={()=>{if(window.confirm('¿Quitar esta quedada de tu lista? Se conservarán el histórico y las valoraciones.'))removing.mutate({data:{id:r.id}});}}><Trash2/>Eliminar</Button>}
          </div></PlanCard>)}
      </section>;});
  const pendingInvites=invitations.data??[];
  const invitationsTab=invitations.isPending?<p className="plan-requests-empty">Cargando tus invitaciones…</p>
    :invitations.isError?<div className="empty-state"><h3>No pudimos cargar tus invitaciones.</h3><Button onClick={()=>void invitations.refetch()}>Volver a intentar</Button></div>
    :pendingInvites.length===0?<div className="empty-state"><h3>Todavía no tienes invitaciones.</h3><p>Cuando alguien apuntado a una quedada te invite, aparecerá aquí.</p></div>
    :<section className="plan-group" aria-label="Invitaciones pendientes"><h2>Pendientes<span>{pendingInvites.length}</span></h2>
      {pendingInvites.map(item=><PlanCard onDetail={setDetail} key={item.id} plan={item.meetup} stage="proxima" tone="pendiente" badge={<span className="request-pill request-pill-pendiente"><UserPlus aria-hidden="true"/>Invitación</span>}>
        <div className="plan-card-foot plan-request-foot"><p><b>{item.inviter}</b> te invita a esta quedada. Si aceptas, enviarás tu solicitud a quien organiza.</p>
          <Button size="sm" onClick={()=>setAccepting({id:item.id,meetup:item.meetup})}><Check/>Aceptar</Button>
          <Button size="sm" variant="outline" disabled={responding.isPending} onClick={()=>responding.mutate({data:{id:item.id,accept:false}},{onSuccess:()=>{toast.success('Invitación rechazada.');}})}><X/>Rechazar</Button>
        </div></PlanCard>)}
    </section>;
  const organizeTab=<>
    <div className="plan-sport-filter" role="group" aria-label="Filtrar por deporte">{[['todos','Todos'],['trekking','Trekking'],['running','Running']].map(([value,label])=><Button key={value} size="sm" variant={sport===value?'default':'ghost'} aria-pressed={sport===value} onClick={()=>setSport(value??'todos')}>{label}</Button>)}</div>
    {owned.length===0?<div className="empty-state"><h3>{allOwned.length?'No organizas planes de este deporte.':'Hay un camino esperando a que lo propongas.'}</h3><Button asChild><Link to="/publicar">Publicar quedada <ArrowUpRight/></Link></Button></div>
    :STAGES.map(({stage,title,badge})=>{
      const group=owned.filter(p=>planStage(p,now)===stage);
      if(!group.length)return null;
      return <section key={stage} className="plan-group" aria-label={`Organizo · ${title}`}><h2>{title}<span>{group.length}</span></h2>
        {group.map(p=>{const order=['pendiente','aceptada','espera','rechazada','cancelada'];const received=requests.filter(r=>r.meetup_id===p.id).sort((a,b)=>order.indexOf(a.status)-order.indexOf(b.status)||a.created_at.localeCompare(b.created_at));const waiting=received.filter(r=>r.status==='espera').length;const pending=received.filter(r=>r.status==='pendiente').length;return <PlanCard onDetail={setDetail} key={p.id} plan={p} stage={stage} badge={stage==='proxima'&&p.status==='cerrada'?'Inscripciones cerradas':badge}>
          <div className="plan-card-foot plan-management">
            <p className="plan-spots">{stage==='proxima'?`${p.spots===0?'Grupo completo':`${p.spots} ${p.spots===1?'plaza libre':'plazas libres'}`}${waiting?` · ${waiting} en lista de espera`:''}${p.car_spots>0?` · coche: ${p.car_spots}`:''}`:stage==='cancelada'?'Quedada cancelada':p.status==='realizada'?'Quedada realizada':'Ya pasó la fecha'}</p>
            <div className="plan-management-actions" role="group" aria-label="Acciones de la quedada">
              
              {stage==='terminada'?<PlanMemories meetup={p}/>:<Button size="sm" variant="outline" onClick={()=>setEditing(p)}><Pencil/>Editar</Button>}
              <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="outline" aria-label="Más opciones"><Ellipsis/></Button></DropdownMenuTrigger><DropdownMenuContent align="end">
                {stage==='proxima'&&<>{canInvite(p,user.id,undefined,now)&&<DropdownMenuItem onSelect={()=>setInviting(p)}><UserPlus/>Invitar a alguien</DropdownMenuItem>}<DropdownMenuItem onSelect={()=>void copyMeetupLink(p.id)}><Link2/>Copiar enlace</DropdownMenuItem><DropdownMenuItem onSelect={()=>void update(p.id,p.status==='cerrada'?'activa':'cerrada')}>{p.status==='cerrada'?'Reabrir inscripciones':'Cerrar inscripciones'}</DropdownMenuItem><DropdownMenuItem onSelect={()=>{if(window.confirm('¿Cancelar esta quedada?'))void update(p.id,'cancelada');}}>Cancelar quedada</DropdownMenuItem></>}
                {stage==='terminada'&&p.status!=='realizada'&&<DropdownMenuItem onSelect={()=>void update(p.id,'realizada')}>Marcar realizada</DropdownMenuItem>}
                {stage!=='proxima'&&<DropdownMenuItem disabled={archiving.isPending} onSelect={()=>{if(window.confirm('¿Quitar esta quedada de tu lista? Se conservarán el histórico y las valoraciones.'))archiving.mutate({data:{id:p.id}});}}><Trash2/>Eliminar de mi lista</DropdownMenuItem>}
              </DropdownMenuContent></DropdownMenu>
            </div>
                      </div>
          <details className="plan-requests"><summary><h4>{stage==='terminada'?'Quién se apuntó':'Solicitudes recibidas'}<span>{received.length}</span>{stage==='proxima'&&pending>0&&<em>{pending} por responder</em>}</h4></summary>
            {received.length===0?<p className="plan-requests-empty">{stage==='proxima'?'Todavía no ha llegado ninguna solicitud.':'Nadie pidió unirse.'}</p>
            :<Accordion type="single" collapsible className="request-accordion"><ul>{received.map(r=>{const name=names[r.profile_id]||'Perfil no disponible';return <li key={r.id} className={`request-item request-item-${r.status}`}>
              <AccordionItem value={r.id} className="request-accordion-item"><AccordionTrigger className="request-who request-accordion-trigger" aria-label={`Ver solicitud de ${name}`}><span className="avatar">{photos[r.profile_id]?<img src={photos[r.profile_id]} width={36} height={36} loading="lazy" alt=""/>:name.slice(0,1)}</span><span className="request-name">{name}</span><StatusPill status={r.status}/></AccordionTrigger><AccordionContent className="request-accordion-content"><PublicProfile id={r.profile_id} label="Ver perfil deportivo"/>
              <dl><div><dt>Nivel</dt><dd>{r.level}</dd></div><div><dt>Transporte</dt><dd>{transportLabel(r.transport)}</dd></div><div><dt>Contacto</dt><dd>{r.contact}</dd></div></dl>
              {p.status==='realizada'&&r.status==='aceptada'&&<div className="request-actions"><CompanionReview meetupId={p.id} profileId={r.profile_id}/></div>}
              {stage==='proxima'&&r.status==='pendiente'&&<div className="request-actions">{[true,false].map(accept=><Button key={String(accept)} size="sm" variant={accept?'default':'outline'} onClick={async()=>{const {error}=await supabase.rpc('decide_request',{request_id:r.id,accept_request:accept});if(error)toast.error('No se pudo revisar. Comprueba las plazas disponibles.');else{toast.success(accept?'Solicitud aceptada':'Solicitud rechazada');await load();}}}>{accept?<Check/>:<X/>}{accept?'Aceptar':'Rechazar'}</Button>)}</div>}
            </AccordionContent></AccordionItem></li>;})}</ul></Accordion>}
          </details></PlanCard>;})}
      </section>;})}
  </>;
  return <main className="page-content"><div className="eyebrow">CAMINOS POR COMPARTIR</div><h1>Mis planes.</h1><p>Tus próximos encuentros, en un mismo lugar.</p>
    {!loading&&<PlansCalendar key={upcoming[0]?.id??'empty'} plans={upcoming}/>}
    <div className="plan-tabs" role="group" aria-label="Qué planes ver"><Button variant={tab==='solicitudes'?'default':'outline'} aria-pressed={tab==='solicitudes'} onClick={()=>setTab('solicitudes')}>Mis solicitudes</Button><Button variant={tab==='organizo'?'default':'outline'} aria-pressed={tab==='organizo'} onClick={()=>setTab('organizo')}>Organizo</Button><Button variant={tab==='invitaciones'?'default':'outline'} aria-pressed={tab==='invitaciones'} onClick={()=>setTab('invitaciones')}>Invitaciones{pendingInvites.length>0&&<span className="plan-tab-count" aria-label={`${pendingInvites.length} pendientes`}>{pendingInvites.length}</span>}</Button></div>
    {detail&&<MeetupDetail meetup={detail} readOnly onClose={()=>setDetail(null)}/>}
    {inviting&&<InvitePeople meetup={inviting} onClose={()=>setInviting(null)}/>}
    {accepting&&<MeetupDetail key={accepting.id} meetup={accepting.meetup} joinInitially onClose={()=>setAccepting(null)} onRequested={()=>{responding.mutate({data:{id:accepting.id,accept:true}});void load();}}/>}
    {editing&&<EditMeetup key={editing.id} meetup={editing} onClose={()=>setEditing(null)} onSaved={load}/>}
    {loading?<p className="mt-8">Cargando tus planes…</p>:<div className="plan-list">{tab==='solicitudes'?requestsTab:tab==='organizo'?organizeTab:invitationsTab}</div>}
  </main>;
}
