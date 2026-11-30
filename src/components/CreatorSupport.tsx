import { useQuery } from '@tanstack/react-query';
import { HeartHandshake } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { useRewardAction } from '@/lib/festivals';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
export function CreatorSupport() {
  const {user}=useAuth(); const {run,busy}=useRewardAction();
  const creators=useQuery({queryKey:['creators'],queryFn:async()=>{const {data,error}=await supabase.from('content_creators').select('*').eq('published',true).order('name').limit(200);if(error)throw error;return data??[];}});
  const support=useQuery({queryKey:['creator-support',user?.id],enabled:!!user,queryFn:async()=>{if(!user)return null;const {data,error}=await supabase.from('creator_support').select('creator_id').eq('user_id',user.id).maybeSingle();if(error)throw error;return data;}});
  return <div className="max-w-md space-y-2"><Label htmlFor="creator-support" className="flex items-center gap-2"><HeartHandshake className="h-4 w-4 text-primary"/>Apoiar um criador</Label><Select value={support.data?.creator_id ?? ''} disabled={!user || busy} onValueChange={id=>void run(()=>supabase.rpc('set_creator_support',{_creator_id:id}),'Criador selecionado')}><SelectTrigger id="creator-support"><SelectValue placeholder={user ? 'Selecionar criador' : 'Entre para apoiar um criador'}/></SelectTrigger><SelectContent>{creators.data?.map(c=><SelectItem key={c.id} value={c.id}>{c.name} · {c.code}</SelectItem>)}</SelectContent></Select>{!creators.data?.length && <p className="text-sm text-muted-foreground">Ainda não há criadores publicados.</p>}</div>;
}
