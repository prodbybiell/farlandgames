import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
export function Leaderboards() {
 const {user}=useAuth();const [regional,setRegional]=useState(false);
 const country=useQuery({queryKey:['ranking-country',user?.id],enabled:!!user,queryFn:async()=>{if(!user)return null;const {data,error}=await supabase.from('profiles').select('country_code').eq('user_id',user.id).maybeSingle();if(error)throw error;return data?.country_code??null;}});
 return <section className="space-y-4"><header className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Top 100 jogadores</h2><div className="flex gap-2"><Button variant={!regional?'default':'outline'} onClick={()=>setRegional(false)}>Global</Button><Button variant={regional?'default':'outline'} onClick={()=>setRegional(true)}>Meu país</Button></div></header>{regional&&!country.data?<p>Escolha o país nas <Link to="/settings" className="text-primary underline">definições da conta</Link> para ver o ranking regional.</p>:<div className="grid gap-4 lg:grid-cols-3">{(['farcoins','games','achievements'] as const).map(metric=><Ranking key={metric} metric={metric} country={regional?country.data??null:null}/>)}</div>}</section>;
}
function Ranking({metric,country}:{metric:'farcoins'|'games'|'achievements';country:string|null}){
 const query=useQuery({queryKey:['leaderboard',metric,country],queryFn:async()=>{const {data,error}=await supabase.rpc('get_leaderboard',{_metric:metric,...(country?{_country:country}:{})});if(error)throw error;return data;}});
 return <article className="rounded-xl border bg-card p-4"><h3 className="mb-3 text-lg font-bold">{({farcoins:'Farcoins',games:'Jogos comprados',achievements:'Conquistas'})[metric]} {country&&`· ${country}`}</h3>{metric==='farcoins'&&<p className="mb-3 text-xs text-muted-foreground">Owners não incluídos</p>}{query.isPending?<p>Carregando…</p>:query.isError?<p role="alert">Não foi possível carregar. <Button variant="outline" onClick={()=>void query.refetch()}>Tentar novamente</Button></p>:<ol className="max-h-96 space-y-2 overflow-y-auto">{query.data?.map(row=><li key={row.user_id} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-2 border-b py-2"><span>#{row.rank}</span><Link to="/profile/$username" params={{username:row.username}} className="truncate text-primary">{row.username}</Link><strong>{row.score.toLocaleString()}</strong></li>)}</ol>}</article>;
}
export function CountrySettings(){
 const {user}=useAuth();const [country,setCountry]=useState('');const [busy,setBusy]=useState(false);
 const query=useQuery({queryKey:['country-settings',user?.id],enabled:!!user,queryFn:async()=>{if(!user)return null;const {data,error}=await supabase.from('profiles').select('country_code').eq('user_id',user.id).maybeSingle();if(error)throw error;return data?.country_code;}});
 return <form className="space-y-3 rounded-2xl bg-card p-6 ring-1 ring-border" onSubmit={async e=>{e.preventDefault();if(!user)return;setBusy(true);const {error}=await supabase.from('profiles').update({country_code:country.trim().toUpperCase()||null}).eq('user_id',user.id);setBusy(false);if(error)alert('Não foi possível guardar o país.');else{await query.refetch();alert('País guardado.');}}}><h2 className="font-bold">País para rankings regionais</h2><p className="text-sm text-muted-foreground">País atual: {query.data||'Não escolhido'}. Este campo é público e escolhido por si.</p><Label htmlFor="profile-country">Código do país (PT, BR, US…)</Label><Input id="profile-country" minLength={2} maxLength={2} pattern="[A-Za-z]{2}" value={country} onChange={e=>setCountry(e.target.value)} placeholder="PT"/><Button disabled={busy}>Guardar país</Button></form>;
}
