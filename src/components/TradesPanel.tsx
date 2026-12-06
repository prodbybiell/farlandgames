import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { parseInventory, useSocialUpdates, type Inventory } from '@/lib/social';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

export function TradesPanel() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [username, setUsername] = useState('');
  const [target, setTarget] = useState('');
  const [offer, setOffer] = useState(0);
  const [ask, setAsk] = useState(0);
  const [note, setNote] = useState('');
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  useSocialUpdates(['trades']);
  const inventory = useQuery({ queryKey: ['trade-inventory', profile?.username, target], enabled: !!profile && !!target, queryFn: async () => {
    if (!profile) throw new Error('Entre para trocar');
    const [mine, theirs] = await Promise.all([supabase.rpc('get_trade_inventory', { _username: profile.username }), supabase.rpc('get_trade_inventory', { _username: target })]);
    if (mine.error) throw mine.error; if (theirs.error) throw theirs.error;
    return { mine: parseInventory(mine.data), theirs: parseInventory(theirs.data) };
  }});
  const trades = useQuery({ queryKey: ['trades', user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return [];
    const { data, error } = await supabase.from('trades').select('*').or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`).order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    const ids = [...new Set((data ?? []).flatMap(t => [t.sender_id, t.recipient_id]))];
    const gameIds = [...new Set((data ?? []).flatMap(t => [...t.sender_game_ids, ...t.recipient_game_ids]))];
    const bannerIds = [...new Set((data ?? []).flatMap(t => [...t.sender_banner_ids, ...t.recipient_banner_ids]))];
    const [people, games, banners] = await Promise.all([
      ids.length ? supabase.from('profiles').select('user_id,username').in('user_id', ids) : Promise.resolve({ data: [], error: null }),
      gameIds.length ? supabase.from('games').select('id,title').in('id', gameIds) : Promise.resolve({ data: [], error: null }),
      bannerIds.length ? supabase.from('site_backgrounds').select('id,name').in('id', bannerIds) : Promise.resolve({ data: [], error: null }),
    ]);
    if (people.error) throw people.error; if (games.error) throw games.error; if (banners.error) throw banners.error;
    const items = (gs: string[], bs: string[]) => [...gs.map(id => games.data?.find(g => g.id === id)?.title ?? 'Jogo indisponível'), ...bs.map(id => banners.data?.find(b => b.id === id)?.name ?? 'Banner exclusivo')];
    return (data ?? []).map(t => ({ ...t, sender: people.data?.find(p => p.user_id === t.sender_id)?.username ?? 'Jogador', recipient: people.data?.find(p => p.user_id === t.recipient_id)?.username ?? 'Jogador', offered: items(t.sender_game_ids, t.sender_banner_ids), requested: items(t.recipient_game_ids, t.recipient_banner_ids) }));
  }});
  const act = async (action: () => PromiseLike<{ error: { message: string } | null }>) => {
    setBusy(true);
    try { const { error } = await action(); if (error) throw new Error(error.message); await qc.invalidateQueries(); toast.success('Troca atualizada'); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível concluir'); }
    finally { setBusy(false); }
  };
  const choices = (inv: Inventory, side: string, other: Inventory) => <div className="min-w-0 space-y-3"><h3 className="font-semibold">{inv.username}</h3><Label htmlFor={`coins-${side}`}>{side === 'mine' ? 'Farcoins que ofereço' : 'Farcoins que peço'}</Label><Input id={`coins-${side}`} type="number" min={0} max={10000000} step={1} value={side === 'mine' ? offer : ask} onChange={e => side === 'mine' ? setOffer(Number(e.target.value)) : setAsk(Number(e.target.value))} />{(['games', 'banners'] as const).map(kind => <fieldset key={kind} className="space-y-2"><legend className="text-sm font-medium">{kind === 'games' ? 'Jogos' : 'Banners exclusivos'}</legend>{inv[kind].filter(item => !other[kind].some(o => o.id === item.id)).map(item => { const key = `${side}-${kind}`; const values = selected[key] ?? []; return <Label key={item.id} className="flex items-center gap-2 py-1"><Checkbox checked={values.includes(item.id)} disabled={!values.includes(item.id) && values.length >= 10} onCheckedChange={v => setSelected(s => ({ ...s, [key]: v ? [...values, item.id] : values.filter(id => id !== item.id) }))} /><span className="break-words">{'title' in item ? item.title : item.name}</span></Label>; })}</fieldset>)}</div>;
  if (!user) return null;
  return <section className="space-y-5"><h2 className="flex items-center gap-2 text-xl font-bold"><ArrowLeftRight />Trocas</h2><form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); setTarget(username.trim()); setSelected({}); }}><Input aria-label="Jogador para trocar" placeholder="Nome do jogador" required minLength={2} maxLength={50} className="min-w-0 flex-1" value={username} onChange={e => setUsername(e.target.value)} /><Button>Consultar inventários</Button></form>
    {inventory.isFetching && <p>Carregando inventários…</p>}{inventory.isError && <p role="alert" className="text-destructive">{inventory.error.message}</p>}
    {inventory.data && <form className="space-y-4 border-y py-4" onSubmit={e => { e.preventDefault(); void act(async () => { const r = await supabase.rpc('create_trade', { _recipient_username: target, _sender_farcoins: offer, _recipient_farcoins: ask, _sender_game_ids: selected['mine-games'] ?? [], _recipient_game_ids: selected['theirs-games'] ?? [], _sender_banner_ids: selected['mine-banners'] ?? [], _recipient_banner_ids: selected['theirs-banners'] ?? [], _note: note }); if (!r.error) { setTarget(''); setUsername(''); setSelected({}); setOffer(0); setAsk(0); setNote(''); } return r; }); }}><div className="grid gap-6 sm:grid-cols-2">{choices(inventory.data.mine, 'mine', inventory.data.theirs)}{choices(inventory.data.theirs, 'theirs', inventory.data.mine)}</div><Input aria-label="Nota da troca" placeholder="Nota" maxLength={300} value={note} onChange={e => setNote(e.target.value)} /><Button disabled={busy || inventory.data.mine.user_id === inventory.data.theirs.user_id}><ArrowLeftRight />Enviar proposta</Button></form>}
    {trades.isError && <Button onClick={() => void trades.refetch()}>Tentar novamente</Button>}{trades.data?.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma troca ainda.</p>}
    {trades.data?.map(t => <article key={t.id} className="space-y-2 rounded-lg border p-4"><h3 className="break-words font-semibold">{t.sender} → {t.recipient}</h3><p className="text-sm">Oferece: {t.sender_farcoins} Farcoins{t.offered.length ? ` · ${t.offered.join(', ')}` : ''}</p><p className="text-sm">Pede: {t.recipient_farcoins} Farcoins{t.requested.length ? ` · ${t.requested.join(', ')}` : ''}</p>{t.note && <p className="break-words text-sm text-muted-foreground">{t.note}</p>}<p className="text-xs text-muted-foreground">{({ pending: 'Pendente', accepted: 'Aceite', declined: 'Recusada', cancelled: 'Cancelada' } as Record<string, string>)[t.status] ?? t.status}</p>{t.status === 'pending' && <div className="flex gap-2">{t.recipient_id === user.id && <Button size="sm" disabled={busy} onClick={() => { if (confirm('Aceitar esta troca? Os itens e Farcoins serão transferidos.')) void act(() => supabase.rpc('accept_trade', { _trade_id: t.id })); }}><Check />Aceitar</Button>}<Button size="sm" variant="outline" disabled={busy} onClick={() => void act(() => supabase.rpc('cancel_or_decline_trade', { _trade_id: t.id }))}><X />{t.sender_id === user.id ? 'Cancelar' : 'Recusar'}</Button></div>}</article>)}
  </section>;
}