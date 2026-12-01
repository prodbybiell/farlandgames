import { useState } from 'react';
import { Gift } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { useRewardAction } from '@/lib/festivals';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
export function RewardCodeForm(){const {user}=useAuth();const {run,busy}=useRewardAction();const [code,setCode]=useState('');return <section className="max-w-lg space-y-3 border-t pt-5"><h2 className="flex items-center gap-2 text-xl font-bold"><Gift className="h-5 w-5 text-primary"/>Resgatar código</h2>{user?<form className="space-y-2" onSubmit={e=>{e.preventDefault();void run(()=>supabase.rpc('redeem_reward_code',{_code:code}),'Código resgatado: recompensas adicionadas à conta').then(ok=>{if(ok)setCode('');});}}><Label htmlFor="redeem-code">Código de Farcoins ou jogo</Label><div className="flex flex-wrap gap-2"><Input id="redeem-code" className="min-w-0 flex-1" required minLength={3} maxLength={50} value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/><Button disabled={busy}>Resgatar</Button></div></form>:<Button asChild variant="outline"><Link to="/auth">Entrar para resgatar</Link></Button>}</section>;}
