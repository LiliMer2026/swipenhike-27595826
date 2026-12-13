import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation,useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Dialog,DialogContent,DialogTitle,DialogDescription } from './ui/dialog';
import { PlanDateTime } from './plan-datetime';
import { MeetupImagePicker } from './meetup-image-picker';
import { useRitmoSession } from './ritmo-session';
import { editMeetup } from '@/lib/meetups.functions';
import { editMeetupSchema,MADRID_ZONES,TREK_PACES,type Meetup } from '@/lib/meetups';
import { meetupImage,selectedMeetupImage,templateImages,type MeetupImageKey } from '@/lib/meetup-images';
import { supabase } from '@/integrations/supabase/client';

export function EditMeetup({meetup,onClose,onSaved}:{meetup:Meetup;onClose:()=>void;onSaved:()=>Promise<void>}){
 const {user,profile}=useRitmoSession();
 const [sport,setSport]=useState(meetup.sport);
 const [picked,setPicked]=useState<MeetupImageKey|'custom'>(meetup.image_path?'custom':selectedMeetupImage(meetup.image_key)?.key??'ridge');
 const [file,setFile]=useState<File|null>(null);
 const [car,setCar]=useState(meetup.car_spots>0);
 const [busy,setBusy]=useState(false);
 const save=useServerFn(editMeetup);const mutation=useMutation({mutationFn:save});const query=useQueryClient();
 const image=picked==='custom'?picked:selectedMeetupImage(picked)?.key??templateImages(sport)[0]?.key??'ridge';
 return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}><DialogContent className="detail-dialog edit-plan-dialog" onEscapeKeyDown={e=>{if(busy)e.preventDefault();}}><DialogTitle>Editar quedada</DialogTitle><DialogDescription>Actualiza tu plan. Se conservan las solicitudes y las personas aceptadas.</DialogDescription>
 <form className="form-grid two-cols" onSubmit={async e=>{
  e.preventDefault();if(!user||busy)return;
  const f=new FormData(e.currentTarget);const raw=Object.fromEntries(f.entries());
  const ext=file?.type==='image/png'?'png':file?.type==='image/webp'?'webp':'jpg';
  const path=image==='custom'?(file?`${user.id}/${crypto.randomUUID()}.${ext}`:meetup.image_path??undefined):undefined;
  const parsed=editMeetupSchema.safeParse({...raw,duration_min:Math.round(Number(raw['duration_h'])*60),image_key:image==='custom'?meetup.image_key:image,image_path:path,women_only:f.get('women_only')==='on'});
  if(!parsed.success){toast.error(parsed.error.issues[0]?.message??'Revisa el formulario');return;}
  setBusy(true);let uploaded=false;
  try{
   if(file&&path&&image==='custom'){const {error}=await supabase.storage.from('meetup-images').upload(path,file,{contentType:file.type});if(error)throw new Error('No se pudo subir tu foto');uploaded=true;}
   await mutation.mutateAsync({data:{id:meetup.id,values:parsed.data,expectedSpots:meetup.spots,expectedCarSpots:meetup.car_spots}});uploaded=false;
   await Promise.all([query.invalidateQueries({queryKey:['meetups']}),query.invalidateQueries({queryKey:['meetup',meetup.id]}),query.invalidateQueries({queryKey:['memories']})]);
   await onSaved();toast.success('Quedada actualizada.');onClose();
  }catch(error){if(uploaded&&path)await supabase.storage.from('meetup-images').remove([path]);toast.error(error instanceof Error?error.message:'No se pudo guardar');}finally{setBusy(false);}
 }}>
 <label className="wide">Nombre del plan<input name="title" required minLength={5} maxLength={100} defaultValue={meetup.title}/></label>
 <MeetupImagePicker sport={sport} value={image} onChange={setPicked} file={file} onFile={setFile} {...(meetup.image_path?{currentImage:meetupImage(meetup).url}:{})}/>
 <label>Deporte<select name="sport" value={sport} onChange={e=>setSport(e.target.value)}><option value="trekking">Trekking</option><option value="running">Running</option></select></label>
 <PlanDateTime initialValue={meetup.starts_at}/>
 <label className="wide">Punto de encuentro público<input name="location" required minLength={5} maxLength={200} defaultValue={meetup.location}/></label>
 <label>Zona de salida<select name="zone" required defaultValue={meetup.zone||''}><option value="" disabled>Elige una zona</option>{MADRID_ZONES.map(zone=><option key={zone}>{zone}</option>)}</select></label>
 <label>Duración estimada · horas<input name="duration_h" type="number" min={0.25} max={24} step="any" required defaultValue={(meetup.duration_min??60)/60}/></label>
 <label>Distancia · km<input name="distance" type="number" min={1} max={100} step="0.1" required defaultValue={meetup.distance}/></label>
 <label>Desnivel · m<input name="elevation" type="number" min={0} max={5000} required defaultValue={meetup.elevation}/></label>
 {sport==='running'?<label>Ritmo running · min/km<input name="pace" type="number" min={2} max={15} step="0.1" required defaultValue={meetup.pace}/></label>:<><input type="hidden" name="pace" value={meetup.pace}/><label>Ritmo de la ruta<select name="trek_pace" defaultValue={meetup.trek_pace??'moderado'}>{TREK_PACES.map(pace=><option key={pace.value} value={pace.value}>{pace.label}</option>)}</select></label></>}
 <label>Plazas disponibles<input name="spots" type="number" min={0} max={50} required defaultValue={meetup.spots}/></label>
 <label className="check-label"><input type="checkbox" checked={car} onChange={e=>setCar(e.target.checked)}/>Llevo coche</label>
 {car?<label>Plazas libres en tu coche<input name="car_spots" type="number" min={0} max={8} required defaultValue={meetup.car_spots}/></label>:<input type="hidden" name="car_spots" value="0"/>}
 <label className="check-label"><input name="women_only" type="checkbox" defaultChecked={meetup.women_only} disabled={profile?.gender!=='mujer'}/>Solo mujeres</label>
 <label className="wide">Sobre el plan<textarea name="description" maxLength={2000} defaultValue={meetup.description}/></label>
 <label className="wide">Material, hora de vuelta y plan B<textarea name="safety" required={sport==='trekking'} minLength={sport==='trekking'?10:0} maxLength={2000} defaultValue={meetup.safety}/></label>
 <label className="wide">Enlace a la ruta<input name="route_url" type="url" defaultValue={meetup.route_url??''}/></label>
 <p className="notice wide">Las plazas indicadas son las que quedan libres, no el tamaño total del grupo.</p>
 <div className="edit-plan-actions wide"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar cambios</Button><Button disabled={busy}>{busy?'Guardando…':'Guardar cambios'}</Button></div>
 </form></DialogContent></Dialog>;
}
