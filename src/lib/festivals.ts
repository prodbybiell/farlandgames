import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
export function useFestivals() {
  return useQuery({queryKey:['festivals'], queryFn: async () => {
    const {data,error} = await supabase.from('festivals').select('*').order('id').limit(2);
    if(error) throw error; return data ?? [];
  }});
}
export function useFestivalClock() {
  const [now,setNow]=useState(0);
  useEffect(()=>{setNow(Date.now()); const timer=setInterval(()=>setNow(Date.now()),1000); return ()=>clearInterval(timer);},[]);
  return now;
}
export function useRewardAction() {
  const qc=useQueryClient(); const [busy,setBusy]=useState(false);
  const run=async (work:()=>PromiseLike<{error:{message:string}|null}>,message='Guardado')=>{
    if(busy) return false; setBusy(true);
    try {const {error}=await work(); if(error) throw error; await qc.invalidateQueries(); toast.success(message); return true;}
    catch(e){toast.error(e instanceof Error ? e.message : (e as {message?:string}).message ?? 'Não foi possível concluir');return false;}
    finally{setBusy(false);}
  };
  return {run,busy};
}
