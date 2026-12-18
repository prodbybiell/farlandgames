import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift, RotateCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { spinCost, prizeChance } from '@/lib/roulette';
import { Button } from '@/components/ui/button';
export const Route = createFileRoute('/roulette')({
 head: () => ({ meta: [{ title: 'Roleta diária — FarlandGames' }, { name: 'description', content: 'Um giro grátis por dia para ganhar Farcoins, banners e jogos.' }, { property: 'og:title', content: 'Roleta diária — FarlandGames' }, { property: 'og:description', content: 'Descubra os prémios da roleta do FarlandGames.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
 component: RoulettePage,
});
function RoulettePage() {
 const { user } = useAuth(); const qc = useQueryClient();
 const options = useQuery({ queryKey: ['roulette-options', user?.id], queryFn: async () => { const { data, error } = await supabase.rpc('get_roulette_options'); if (error) throw error; return data; } });
 const status = useQuery({ queryKey: ['roulette-status', user?.id], enabled: !!user, queryFn: async () => { const { data, error } = await supabase.rpc('get_my_roulette_status'); if (error) throw error; return data as { spins_today: number; available: boolean }; } });
 const spin = useMutation({ mutationFn: async () => { const { data, error } = await supabase.rpc('spin_roulette'); if (error) throw new Error(error.message); return data as { name: string; balance: number; cost: number }; }, onSuccess: async () => { await Promise.all(['roulette-status', 'roulette-options', 'farcoins', 'purchases', 'trade-inventory', 'leaderboard'].map(key => qc.invalidateQueries({ queryKey: [key] }))); } });
 const prizes = options.data ?? [];
 return <div className="mx-auto max-w-4xl space-y-6"><header><h1 className="text-3xl font-bold">Roleta diária</h1><p className="mt-2 text-muted-foreground">Um giro gratuito por dia UTC. Depois, cada giro custa 25 Farcoins.</p></header>
 <div className="grid gap-8 rounded-2xl border bg-card p-6 md:grid-cols-2"><div className="flex flex-col items-center justify-center gap-6"><div className={`flex aspect-square w-full max-w-72 items-center justify-center rounded-full border-8 border-primary bg-accent shadow-xl ${spin.isPending ? 'animate-spin motion-reduce:animate-none' : ''}`}><div className="flex flex-col items-center gap-2 rounded-full border bg-background p-8"><Gift className="h-12 w-12 text-primary"/><span className="font-bold">FarlandGames</span></div></div>
 {user ? <Button size="lg" disabled={spin.isPending || status.isPending || status.isError || !status.data?.available || !prizes.length} onClick={() => spin.mutate()}><RotateCw />{spin.isPending ? 'A sortear…' : `Girar · ${spinCost(status.data?.spins_today ?? 0) === 0 ? 'Grátis' : '25 Farcoins'}`}</Button> : <Button asChild><Link to="/auth">Entrar para girar</Link></Button>}
 {spin.isError && <p role="alert" className="text-sm text-destructive">{spin.error.message}</p>}{spin.data && <div role="status" className="rounded-xl border border-primary bg-accent p-4 text-center"><strong>Ganhou: {spin.data.name}</strong><p className="text-sm">Prémio entregue. Saldo: {spin.data.balance} Farcoins.</p></div>}</div>
 <div className="space-y-4"><h2 className="text-xl font-bold">Prémios e chances</h2><p className="text-xs text-muted-foreground">Os pesos publicados somam 100%. Banners mantêm as suas restrições; jogos já possuídos são substituídos por outro jogo pago elegível.</p>{options.isPending ? <p>A carregar prémios…</p> : options.isError ? <p role="alert">Não foi possível carregar. <Button variant="outline" onClick={() => void options.refetch()}>Tentar novamente</Button></p> : !prizes.length ? <p>O Admin ainda precisa de configurar prémios elegíveis.</p> : <ul className="space-y-2">{prizes.map(prize => <li key={prize.id} className="flex justify-between gap-3 rounded-xl border p-3"><span>{prize.name}{prize.scope === 'henricaco' && <small className="block text-primary">Festa do Henricaco</small>}</span><strong>{prizeChance(prize.weight, 100).toFixed(1)}%</strong></li>)}</ul>}{user && <p className="text-sm text-muted-foreground">{!status.data?.available && "Configuração incompleta ou prémios não elegíveis para esta conta. "}Giros hoje: {status.data?.spins_today ?? 0} · Histórico e prémios são guardados na sua conta.</p>}</div></div>
 </div>;
}
