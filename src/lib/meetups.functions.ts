import { createServerFn } from '@tanstack/react-start';
import { publicClient } from './public-client.server';
import { queryOptions } from '@tanstack/react-query';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { meetupSchema, profileSchema, editMeetupSchema, canEditMeetup, validEditedDate, cleanGear, joinFailureMessage } from './meetups';
import { z } from 'zod';
import { ownsProfilePhoto } from './profile-photos';
export const listMeetups=createServerFn({method:'GET'}).handler(async()=>{
 const client=publicClient();
 const [{data,error},counts]=await Promise.all([client.from('meetups').select('*').gte('starts_at',new Date().toISOString()).order('starts_at').limit(80),client.rpc('meetup_going_counts')]);
 if(error)throw new Error('No pudimos cargar las quedadas');
 const going=new Map((counts.data??[]).map(row=>[row.meetup_id,row.going]));
 return data.map(meetup=>({...meetup,going:going.get(meetup.id)??0}));
});
/** One plan by id for its shareable page; null when it does not exist or is not publicly visible. */
export const getMeetup=createServerFn({method:'GET'}).inputValidator(z.object({id:z.uuid()})).handler(async({data})=>{
 const {data:meetup,error}=await publicClient().from('meetups').select('*').eq('id',data.id).maybeSingle();if(error)throw new Error('No pudimos cargar la quedada');return meetup;
});
export const meetupQuery=(id:string)=>queryOptions({queryKey:['meetup',id],queryFn:()=>getMeetup({data:{id}})});
export const meetupsQuery=queryOptions({queryKey:['meetups'],queryFn:()=>listMeetups()});
export const saveProfile=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(profileSchema).handler(async({data,context})=>{const {terms,...values}=data;const {error}=await context.supabase.from('profiles').upsert({...values,id:context.userId,terms_at:new Date().toISOString()});if(error)throw new Error('No se pudo guardar el perfil');return true;});
export const publishMeetup=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(meetupSchema).handler(async({data,context})=>{const {whatsapp_url,...values}=data;const {data:profile}=await context.supabase.from('profiles').select('name,gender,adult,terms_at').eq('id',context.userId).single();if(!profile?.adult||!profile.terms_at)throw new Error('Completa primero tu perfil');if(values.women_only&&profile.gender!=='mujer')throw new Error('Solo las cuentas mujer pueden publicar esta quedada');if(values.image_path){if(!ownsProfilePhoto(values.image_path,context.userId))throw new Error('La foto no pertenece a tu cuenta');const {data:files,error:fileError}=await context.supabase.storage.from('meetup-images').list(context.userId,{search:values.image_path.split('/')[1]??'',limit:100});if(fileError||!files?.some(file=>values.image_path===`${context.userId}/${file.name}`))throw new Error('No encontramos la foto que has subido');}const {data:meetup,error}=await context.supabase.from('meetups').insert({...values,starts_at:new Date(values.starts_at).toISOString(),organizer_id:context.userId,organizer_name:profile.name,image_key:values.image_key??(values.sport==='running'?'runners':'hiking'),image_path:values.image_path??null,trek_pace:values.sport==='trekking'?(values.trek_pace??'moderado'):null,terrain:values.terrain||null,gear:cleanGear(values.sport,values.gear)}).select().single();if(error||!meetup)throw new Error('No se pudo publicar la quedada');if(whatsapp_url){const {error:linkError}=await context.supabase.from('meetup_links').insert({meetup_id:meetup.id,whatsapp_url});if(linkError){await context.supabase.from('meetups').delete().eq('id',meetup.id);throw new Error('No se pudo guardar el grupo de WhatsApp');}}return meetup;});
export const requestJoin=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({meetup_id:z.uuid(),contact:z.string().trim().min(5).max(150),level:z.string().trim().min(2).max(200),transport:z.string().min(2).max(100),wants_car:z.boolean()})).handler(async({data,context})=>{const {data:row,error}=await context.supabase.from('requests').insert({...data,profile_id:context.userId}).select('status').single();if(row&&!error)return {waitlist:row.status==='espera'};
 // A withdrawn request keeps its row, so joining again reactivates it instead of inserting a duplicate.
 if(error?.code==='23505'){const {data:status,error:again}=await context.supabase.rpc('rejoin_meetup',{p_meetup_id:data.meetup_id,p_contact:data.contact,p_level:data.level,p_transport:data.transport,p_wants_car:data.wants_car});if(!again&&status)return {waitlist:status==='espera'};console.error('[requestJoin] rejoin failed',again?.code,again?.message);throw new Error(joinFailureMessage(again?.message));}
 console.error('[requestJoin] insert failed',error?.code,error?.message);throw new Error(joinFailureMessage(error?.message));});
export const deleteAccount=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const {data:photos,error:listError}=await context.supabase.storage.from('profile-photos').list(context.userId,{limit:100});if(listError)throw new Error('No se pudieron revisar tus fotos');if(photos?.length){const {error:photoError}=await context.supabase.storage.from('profile-photos').remove(photos.map(photo=>`${context.userId}/${photo.name}`));if(photoError)throw new Error('No se pudieron borrar tus fotos');}const {data:covers}=await context.supabase.storage.from('meetup-images').list(context.userId,{limit:1000});if(covers?.length){const {error:coverError}=await context.supabase.storage.from('meetup-images').remove(covers.map(cover=>`${context.userId}/${cover.name}`));if(coverError)throw new Error('No se pudieron borrar tus fotos');}const {data:memories,error:memoryRead}=await context.supabase.from('meetup_memories').select('path').eq('profile_id',context.userId).limit(1000);if(memoryRead)throw new Error('No se pudieron revisar tus fotos de quedadas');if(memories?.length){const {error:memoryError}=await context.supabase.storage.from('meetup-memories').remove(memories.map(photo=>photo.path));if(memoryError)throw new Error('No se pudieron borrar tus fotos de quedadas');}const {error}=await supabaseAdmin.auth.admin.deleteUser(context.userId);if(error)throw new Error('No se pudo borrar tu cuenta');return true;});

export const saveProfilePhoto=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({path:z.string().max(120)})).handler(async({data,context})=>{
 if(!ownsProfilePhoto(data.path,context.userId))throw new Error('La foto no pertenece a tu cuenta');
 const fileName=data.path.split('/')[1];const {data:files,error:fileError}=await context.supabase.storage.from('profile-photos').list(context.userId,{search:fileName??'',limit:100});
 if(fileError||!files?.some(file=>file.name===fileName))throw new Error('Primero sube una foto válida');
 const {data:profile,error}=await context.supabase.from('profiles').update({avatar_path:data.path}).eq('id',context.userId).select('id').maybeSingle();
 if(error||!profile)throw new Error('Guarda primero tu perfil');return true;
});
export const removeRequest=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.uuid()})).handler(async({data,context})=>{
 const {error}=await context.supabase.rpc('dismiss_request',{request_id:data.id});
 if(error)throw new Error('Solo puedes eliminar solicitudes rechazadas o de quedadas terminadas o canceladas.');return true;
});

export const archiveMeetup=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.uuid()})).handler(async({data,context})=>{
 const {error}=await context.supabase.rpc('archive_my_meetup',{meetup_id:data.id});
 if(error)throw new Error('Solo puedes quitar tus quedadas terminadas o canceladas.');return true;
});

export const leaveMeetup=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.uuid()})).handler(async({data,context})=>{
 const {error}=await context.supabase.rpc('leave_meetup',{request_id:data.id});
 if(error)throw new Error('No se pudo retirar. Solo puedes hacerlo antes de la quedada.');return true;
});

export const editMeetup=createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
 .inputValidator(z.object({id:z.uuid(),values:editMeetupSchema,expectedSpots:z.number(),expectedCarSpots:z.number()}))
 .handler(async({data,context})=>{
 const {data:existing,error:readError}=await context.supabase.from('meetups').select('*').eq('id',data.id).maybeSingle();
 if(readError||!existing||existing.organizer_id!==context.userId)throw new Error('Solo puedes editar las quedadas que organizas.');
 if(!canEditMeetup(existing,context.userId))throw new Error('Las quedadas terminadas no se pueden editar. Puedes añadir fotos y stories.');
 if(!validEditedDate(data.values.starts_at,existing.starts_at))throw new Error('Elige una fecha futura.');
 const {data:profile}=await context.supabase.from('profiles').select('gender').eq('id',context.userId).single();
 if(data.values.women_only&&profile?.gender!=='mujer')throw new Error('Solo las cuentas mujer pueden publicar esta quedada.');
 const path=data.values.image_path;
 if(path){
  if(!ownsProfilePhoto(path,context.userId))throw new Error('La foto no pertenece a tu cuenta');
  const {data:files,error}=await context.supabase.storage.from('meetup-images').list(context.userId,{search:path.split('/')[1]??'',limit:100});
  if(error||!files?.some(file=>path===`${context.userId}/${file.name}`))throw new Error('No encontramos la foto que has subido');
 }
 const moved=data.values.location!==existing.location||data.values.zone!==existing.zone;
 const {data:updated,error}=await context.supabase.from('meetups').update({...data.values,
  starts_at:new Date(data.values.starts_at).toISOString(),image_key:data.values.image_key??existing.image_key,image_path:path??null,
  trek_pace:data.values.sport==='trekking'?(data.values.trek_pace??'moderado'):null,terrain:data.values.terrain||null,gear:cleanGear(data.values.sport,data.values.gear),
  ...(moved?{lat:null,lng:null}:{})
 }).eq('id',data.id).eq('organizer_id',context.userId).eq('spots',data.expectedSpots).eq('car_spots',data.expectedCarSpots).select('id').maybeSingle();
 if(error||!updated)throw new Error('No se pudo guardar. Cierra y vuelve a abrir la edición para actualizar las plazas.');
 return true;
});
