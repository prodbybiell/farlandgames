import { Suspense, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { rankingQuery, normalizeRankingPeriod, RANKING_PERIODS, type RankingPeriod } from '@/lib/rankings';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
export function Leaderboards({ period: rawPeriod, regional = false, onChange }: { period?: string | undefined; regional?: boolean; onChange: (next: { period?: string; region?: string }) => void }) {
 const { user } = useAuth();
 const period = normalizeRankingPeriod(rawPeriod);
 const country = useQuery({ queryKey: ['ranking-country', user?.id], enabled: !!user, queryFn: async () => { if (!user) return null; const { data, error } = await supabase.from('profiles').select('country_code').eq('user_id', user.id).maybeSingle(); if (error) throw error; return data?.country_code ?? null; } });
 return <section className="space-y-6"><header><h1 className="text-3xl font-bold">Rankings</h1><p className="mt-2 text-muted-foreground">Top 100 de Farcoins, jogos comprados e conquistas.</p></header>
 <div className="flex flex-wrap gap-2" aria-label="Região do ranking"><Button variant={!regional ? 'default' : 'outline'} onClick={() => onChange({ period })}>Mundial</Button><Button variant={regional ? 'default' : 'outline'} onClick={() => onChange({ period, region: 'country' })}>Regional · meu país</Button></div>
 <div className="flex flex-wrap gap-2" aria-label="Período do ranking">{RANKING_PERIODS.map(value => <Button key={value} variant={period === value ? 'default' : 'outline'} onClick={() => onChange({ period: value, ...(regional ? { region: 'country' } : {}) })}>{({ all: 'Todos os tempos', daily: 'Diário', weekly: 'Semanal', monthly: 'Mensal' })[value]}</Button>)}</div>
 {period !== 'all' && <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Períodos de calendário UTC. Farcoins conta os ganhos registados a partir da ativação destes rankings, não o saldo total nem um histórico inventado.</p>}
 {regional && country.isPending && user ? <p>Carregando país…</p> : regional && !country.data ? <p>Escolha o país nas <Link to="/settings" className="text-primary underline">definições da conta</Link> para ver o ranking regional.</p> : <div className="grid gap-4 lg:grid-cols-3">{(['farcoins', 'games', 'achievements'] as const).map(metric => <Suspense key={metric} fallback={<p>A carregar ranking…</p>}><Ranking metric={metric} country={regional ? country.data ?? null : null} period={period} /></Suspense>)}</div>}
 </section>;
}
function Ranking({ metric, country, period }: { metric: 'farcoins' | 'games' | 'achievements'; country: string | null; period: RankingPeriod }) {
 const query = useSuspenseQuery(rankingQuery(metric, country, period));
 return <article className="rounded-xl border bg-card p-4"><h2 className="mb-3 text-lg font-bold">{({ farcoins: period === 'all' ? 'Farcoins' : 'Farcoins ganhos', games: 'Jogos comprados', achievements: 'Conquistas' })[metric]}{country && ` · ${country}`}</h2>{metric === 'farcoins' && <p className="mb-3 text-xs text-muted-foreground">Owners não incluídos</p>}{query.isPending ? <p>Carregando…</p> : query.isError ? <p role="alert">Não foi possível carregar. <Button variant="outline" onClick={() => void query.refetch()}>Tentar novamente</Button></p> : <><ol className="max-h-[65vh] space-y-2 overflow-y-auto">{query.data?.map(row => <li key={row.user_id} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-2 border-b py-2"><span>#{row.rank}</span><Link to="/profile/$username" params={{ username: row.username }} className="truncate text-primary">{row.username}</Link><strong>{row.score.toLocaleString()}</strong></li>)}</ol>{!query.data?.length && <p className="text-sm text-muted-foreground">Sem resultados neste período.</p>}</>}</article>;
}
export function CountrySettings(){
 const {user}=useAuth();const [country,setCountry]=useState('');const [busy,setBusy]=useState(false);
 const query=useQuery({queryKey:['country-settings',user?.id],enabled:!!user,queryFn:async()=>{if(!user)return null;const {data,error}=await supabase.from('profiles').select('country_code').eq('user_id',user.id).maybeSingle();if(error)throw error;return data?.country_code;}});
 return <form className="space-y-3 rounded-2xl bg-card p-6 ring-1 ring-border" onSubmit={async e=>{e.preventDefault();if(!user)return;setBusy(true);const {error}=await supabase.from('profiles').update({country_code:country.trim().toUpperCase()||null}).eq('user_id',user.id);setBusy(false);if(error)alert('Não foi possível guardar o país.');else{await query.refetch();alert('País guardado.');}}}><h2 className="font-bold">País para rankings regionais</h2><p className="text-sm text-muted-foreground">País atual: {query.data||'Não escolhido'}. Este campo é público e escolhido por si.</p><Label htmlFor="profile-country">Código do país (PT, BR, US…)</Label><Input id="profile-country" minLength={2} maxLength={2} pattern="[A-Za-z]{2}" value={country} onChange={e=>setCountry(e.target.value)} placeholder="PT"/><Button disabled={busy}>Guardar país</Button></form>;
}
