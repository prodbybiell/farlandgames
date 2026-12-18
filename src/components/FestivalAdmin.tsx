import { RouletteAdmin } from '@/components/RouletteAdmin';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PartyPopper, Check, X, Pencil } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFestivals, useRewardAction } from '@/lib/festivals';
import { validPollOptions } from '@/lib/festival-rules';
import type { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';

function FestivalSettings({ festival }: { festival: Tables<'festivals'> }) {
  const { run, busy } = useRewardAction();
  const [name, setName] = useState(festival.name);
  const [start, setStart] = useState(festival.starts_at.slice(0, 16));
  const [end, setEnd] = useState(festival.ends_at.slice(0, 16));
  const [active, setActive] = useState(festival.active);
  return <form className="space-y-3 border-b pb-5" onSubmit={e => {e.preventDefault(); void run(() => supabase.from('festivals').update({name, active, starts_at: new Date(`${start}Z`).toISOString(), ends_at: new Date(`${end}Z`).toISOString()}).eq('id',festival.id));}}>
    <h3 className="font-bold">{festival.name}</h3>
    <Label htmlFor={`name-${festival.id}`}>Nome da festa</Label><Input id={`name-${festival.id}`} required value={name} onChange={e=>setName(e.target.value)}/>
    <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label htmlFor={`start-${festival.id}`}>Início (UTC)</Label><Input id={`start-${festival.id}`} required type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></div><div className="space-y-1"><Label htmlFor={`end-${festival.id}`}>Fim (UTC)</Label><Input id={`end-${festival.id}`} required type="datetime-local" min={start} value={end} onChange={e=>setEnd(e.target.value)}/></div></div>
    <div className="flex items-center gap-2"><Switch id={`active-${festival.id}`} checked={active} onCheckedChange={setActive}/><Label htmlFor={`active-${festival.id}`}>Festa ativada</Label></div><Button disabled={busy}>Guardar festa</Button>
  </form>;
}
function PackageEditor({pkg}:{pkg:Tables<'farcoin_packages'>}) {
  const {run,busy}=useRewardAction(); const [coins,setCoins]=useState(String(pkg.coins)); const [price,setPrice]=useState((pkg.price_cents/100).toFixed(2)); const [extra,setExtra]=useState(pkg.festival_coins===null?'':String(pkg.festival_coins)); const [promo,setPromo]=useState(pkg.festival_price_cents===null?'':(pkg.festival_price_cents/100).toFixed(2)); const [published,setPublished]=useState(pkg.published);
  return <form className="grid gap-3 border-b pb-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();void run(()=>supabase.from('farcoin_packages').update({coins:Number(coins),price_cents:Math.round(Number(price)*100),festival_coins:extra?Number(extra):null,festival_price_cents:promo?Math.round(Number(promo)*100):null,published}).eq('id',pkg.id));}}>
    <h4 className="font-semibold sm:col-span-2">{pkg.id}</h4>
    <div><Label htmlFor={`coins-${pkg.id}`}>Farcoins normais</Label><Input id={`coins-${pkg.id}`} type="number" required min="1" step="1" value={coins} onChange={e=>setCoins(e.target.value)}/></div>
    <div><Label htmlFor={`price-${pkg.id}`}>Preço normal (€)</Label><Input id={`price-${pkg.id}`} type="number" required min="0.01" step="0.01" value={price} onChange={e=>setPrice(e.target.value)}/></div>
    <div><Label htmlFor={`extra-${pkg.id}`}>Farcoins na Festa del Henricaco</Label><Input id={`extra-${pkg.id}`} type="number" min="1" step="1" placeholder="Usar valor normal" value={extra} onChange={e=>setExtra(e.target.value)}/></div>
    <div><Label htmlFor={`promo-${pkg.id}`}>Preço na festa (€)</Label><Input id={`promo-${pkg.id}`} type="number" min="0.01" step="0.01" placeholder="Usar preço normal" value={promo} onChange={e=>setPromo(e.target.value)}/></div>
    <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Switch id={`published-${pkg.id}`} checked={published} onCheckedChange={setPublished}/><Label htmlFor={`published-${pkg.id}`}>Publicado na loja</Label><Button disabled={busy} size="sm">Guardar pacote</Button></div>
  </form>;
}
function ChallengeEditor({challenge,games}:{challenge:Tables<'festival_challenges'>;games:{id:string;title:string}[]}) {
  const {run,busy}=useRewardAction();const [title,setTitle]=useState(challenge.title);const [description,setDescription]=useState(challenge.description);const [game,setGame]=useState(challenge.game_id??'');
  return <form className="space-y-2 border-b pb-4" onSubmit={e=>{e.preventDefault();void run(()=>supabase.from('festival_challenges').update({title,description,game_id:game||null}).eq('id',challenge.id));}}><h4 className="font-semibold">Desafio {challenge.slot} · Entrada 15 FC · Recompensa 25 FC</h4><Label htmlFor={`challenge-${challenge.id}`}>Título</Label><Input id={`challenge-${challenge.id}`} required value={title} onChange={e=>setTitle(e.target.value)}/><Label htmlFor={`description-${challenge.id}`}>Objetivo</Label><Textarea id={`description-${challenge.id}`} value={description} onChange={e=>setDescription(e.target.value)}/><Label htmlFor={`game-${challenge.id}`}>Jogo</Label><select id={`game-${challenge.id}`} className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={game} onChange={e=>setGame(e.target.value)}><option value="">Sem jogo associado</option>{games.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select><Button size="sm" disabled={busy}>Guardar desafio</Button></form>;
}
export function FestivalAdmin() {
  const {data:festivals=[]}=useFestivals();const {run,busy}=useRewardAction();
  const packages=useQuery({queryKey:['admin-packages'],queryFn:async()=>{const {data,error}=await supabase.from('farcoin_packages').select('*').order('sort_order');if(error)throw error;return data??[];}});
  const challenges=useQuery({queryKey:['admin-challenges'],queryFn:async()=>{const {data,error}=await supabase.from('festival_challenges').select('*').order('slot');if(error)throw error;return data??[];}});
  const games=useQuery({queryKey:['festival-game-options'],queryFn:async()=>{const {data,error}=await supabase.from('games').select('id,title').order('title');if(error)throw error;return data??[];}});
  const entries=useQuery({queryKey:['admin-challenge-entries'],queryFn:async()=>{const {data,error}=await supabase.from('challenge_entries').select('*').eq('status','submitted').order('created_at');if(error)throw error;return data??[];}});
  const polls=useQuery({queryKey:['admin-polls'],queryFn:async()=>{const {data,error}=await supabase.from('festival_polls').select('*').order('created_at',{ascending:false});if(error)throw error;return data??[];}});
  const [pollId,setPollId]=useState<string|null>(null); const [title,setTitle]=useState('');const [options,setOptions]=useState('');const [published,setPublished]=useState(false);
  return <section className="space-y-6 border-b pb-6"><h2 className="flex items-center gap-2 text-xl font-bold"><PartyPopper/>Festas</h2>
    <RouletteAdmin />
    <div className="grid gap-6 lg:grid-cols-2">{festivals.map(f=><FestivalSettings key={`${f.id}-${f.activation_id}-${f.ends_at}-${f.active}`} festival={f}/>)}</div>
    <details className="space-y-4"><summary className="cursor-pointer font-semibold">Pacotes de Farcoins</summary><div className="grid gap-5 lg:grid-cols-2">{packages.data?.map(p=><PackageEditor key={`${p.id}-${p.coins}-${p.price_cents}-${p.festival_coins}-${p.festival_price_cents}`} pkg={p}/>)}</div></details>
    <details className="space-y-4"><summary className="cursor-pointer font-semibold">Cinco desafios · aprovação pelo Admin</summary><div className="grid gap-5 lg:grid-cols-2">{challenges.data?.map(c=><ChallengeEditor key={`${c.id}-${c.title}-${c.description}-${c.game_id}`} challenge={c} games={games.data??[]}/>)}</div></details>
    <div className="space-y-3"><div className="flex items-center justify-between gap-2"><h3 className="font-bold">Pedidos de aprovação</h3><Button size="sm" variant="outline" onClick={()=>void entries.refetch()}>Atualizar</Button></div>{!entries.data?.length && <p className="text-sm text-muted-foreground">Nenhum pedido pendente.</p>}{entries.data?.map(e=><article key={e.id} className="space-y-2 rounded-lg border bg-card p-4"><h4 className="font-semibold">{challenges.data?.find(c=>c.id===e.challenge_id)?.title??'Desafio'}</h4><p className="break-all text-xs text-muted-foreground">Jogador: {e.user_id}</p><p className="whitespace-pre-wrap break-words text-sm">{e.evidence}</p><div className="flex flex-wrap gap-2"><Button disabled={busy} size="sm" onClick={()=>void run(()=>supabase.rpc('review_festival_challenge',{_entry_id:e.id,_approve:true}),'Aprovado · 25 Farcoins entregues')}><Check/>Aprovar · 25 FC</Button><Button disabled={busy} size="sm" variant="outline" onClick={()=>void run(()=>supabase.rpc('review_festival_challenge',{_entry_id:e.id,_approve:false}),'Devolvido para nova tentativa')}><X/>Devolver</Button></div></article>)}</div>
    <details className="space-y-4"><summary className="cursor-pointer font-semibold">Votações da Festa do Tejo</summary><form className="max-w-xl space-y-3" onSubmit={e=>{e.preventDefault();const values=options.split('\n').map(o=>o.trim()).filter(Boolean);if(!validPollOptions(values)){void run(()=>Promise.resolve({error:{message:'Use de 2 a 10 opções distintas, até 200 caracteres cada.'}}));return;} void run(()=>pollId?supabase.from('festival_polls').update({title,options:values,published}).eq('id',pollId):supabase.from('festival_polls').insert({title,options:values,published})).then(ok=>{if(ok){setPollId(null);setTitle('');setOptions('');setPublished(false);}});}}><Label htmlFor="poll-title">Pergunta</Label><Input id="poll-title" required value={title} onChange={e=>setTitle(e.target.value)}/><Label htmlFor="poll-options">Opções (uma por linha, de 2 a 10)</Label><Textarea id="poll-options" required rows={5} value={options} onChange={e=>setOptions(e.target.value)}/><div className="flex items-center gap-2"><Switch id="poll-published" checked={published} onCheckedChange={setPublished}/><Label htmlFor="poll-published">Publicada</Label></div><div className="flex gap-2"><Button disabled={busy}>{pollId?'Guardar votação':'Criar votação'}</Button>{pollId&&<Button type="button" variant="outline" onClick={()=>{setPollId(null);setTitle('');setOptions('');setPublished(false);}}>Cancelar</Button>}</div></form>{polls.data?.map(p=><div key={p.id} className="flex items-center justify-between gap-3 border-b py-3"><span className="min-w-0 break-words text-sm">{p.title} · {p.options.length} opções · {p.published?'Publicada':'Rascunho'}</span><Button size="icon" variant="ghost" aria-label={`Editar ${p.title}`} onClick={()=>{setPollId(p.id);setTitle(p.title);setOptions(p.options.join('\n'));setPublished(p.published);}}><Pencil className="h-4 w-4"/></Button></div>)}</details>
  </section>;
}
