import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PartyPopper } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useFestivals, useFestivalClock } from '@/lib/festivals';
import { festivalIsActive } from '@/lib/festival-rules';
import { useAuth } from '@/lib/auth';
export function FestivalAnnouncements() {
  const {data=[]}=useFestivals(); const now=useFestivalClock(); const qc=useQueryClient(); const {user}=useAuth();
  const announced=useRef(new Set<string>());
  useEffect(()=>{announced.current.clear();},[user?.id]);
  useEffect(()=>{
    const ch=supabase.channel(`festivals-${crypto.randomUUID()}`);
    for(const id of ['henricaco','tejo']) ch.on('postgres_changes',{event:'UPDATE',schema:'public',table:'festivals',filter:`id=eq.${id}`},()=>{void qc.invalidateQueries({queryKey:['festivals']});void qc.invalidateQueries({queryKey:['farcoin-packages']});});
    let subscribed=false;
    ch.subscribe(status=>{if(status==='SUBSCRIBED'){const state=qc.getQueryState(['festivals']);if(subscribed || (state && Date.now()-state.dataUpdatedAt>10000 && state.fetchStatus!=='fetching')) void qc.invalidateQueries({queryKey:['festivals']});subscribed=true;}});
    return ()=>{void supabase.removeChannel(ch);};
  },[qc]);
  const active=data.filter(f=>festivalIsActive(f,now));
  useEffect(()=>{for(const f of active) {const key=f.activation_id;if(!announced.current.has(key)){announced.current.add(key);toast(f.name,{icon:<PartyPopper className="h-5 w-5 text-primary" />,duration:7000});}}},[active]);
  if(!active.length) return null;
  return <div className="mb-5 flex flex-wrap gap-3 border-b border-primary/40 pb-4" aria-live="polite">{active.map(f=><div key={f.id} className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold"><PartyPopper className="h-5 w-5 shrink-0 text-primary"/><span>{f.name}</span><span className="text-xs font-normal text-muted-foreground">até {new Date(f.ends_at).toLocaleString('pt-PT')}</span></div>)}</div>;
}
