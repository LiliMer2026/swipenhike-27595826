import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
type Profile=Database['public']['Tables']['profiles']['Row'];
const Session=createContext<{user:User|null;profile:Profile|null;refresh:()=>Promise<void>}>({user:null,profile:null,refresh:async()=>{}});
export function RitmoSession({children}:{children:ReactNode}){const [user,setUser]=useState<User|null>(null);const [profile,setProfile]=useState<Profile|null>(null);const query=useQueryClient();const router=useRouter();async function refresh(){const {data}=await supabase.auth.getUser();setUser(data.user);if(data.user){const {data:p}=await supabase.from('profiles').select('*').eq('id',data.user.id).maybeSingle();setProfile(p);}else setProfile(null);}useEffect(()=>{void refresh();const {data}=supabase.auth.onAuthStateChange(event=>{if(['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)){void refresh();void router.invalidate();if(event!=='SIGNED_OUT')void query.invalidateQueries();}});return()=>data.subscription.unsubscribe();},[]);return <Session.Provider value={{user,profile,refresh}}>{children}</Session.Provider>;}
export function useRitmoSession(){return useContext(Session);}
