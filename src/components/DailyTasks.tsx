import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Coins, Gamepad2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { utcDay, canCompleteTask, secondsLeft } from '@/lib/community';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PaidGameBadge } from '@/components/PaidGameBadge';
export function DailyTasks() {
  const { t } = usePrefs(); const { user } = useAuth(); const qc = useQueryClient();
  const [day, setDay] = useState(utcDay()); const [busy, setBusy] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [started, setStarted] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!active) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [active]);
  useEffect(() => { const timer = setInterval(() => setDay(utcDay()), 30000); return () => clearInterval(timer); }, []);
  const tasks = useQuery({ queryKey: ['daily-tasks', day], queryFn: async () => {
    const { data, error } = await supabase.from('daily_tasks').select('*, games!inner(title,slug,published,is_paid,price)').eq('task_date', day).eq('pending_update', false).eq('games.published', true).order('created_at');
    if (error) throw error; return data ?? [];
  }});
  const completions = useQuery({ queryKey: ['task-completions', user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return []; const { data, error } = await supabase.from('task_completions').select('task_id').eq('user_id', user.id); if (error) throw error; return data ?? [];
  }});
  const selected = tasks.data?.find(task => task.id === active);
  const left = secondsLeft(started, selected?.min_seconds ?? 0, now);
  const done = !!completions.data?.some(c => c.task_id === active);
  const claim = async () => {
    if (!selected || left !== 0 || !user) return;
    setBusy(selected.id);
    try { const { data, error } = await supabase.rpc('claim_task_reward', { _task_id: selected.id }); if (error) throw error; qc.setQueryData(['farcoins', user.id], data); await qc.invalidateQueries({ queryKey: ['task-completions'] }); toast.success(`${selected.reward_coins} Farcoins`); }
    catch (error) { toast.error((error as Error).message); } finally { setBusy(null); }
  };
  return <section className="space-y-4 border-b pb-6">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">{t('dailyTasks')}</h2><span className="text-xs text-muted-foreground">{t('todayUtc')}</span></div>
    {tasks.isPending ? <p>{t('loading')}</p> : tasks.isError || completions.isError ? <p className="text-sm text-muted-foreground">{t('loadError')} <Button variant="ghost" onClick={() => { void tasks.refetch(); if (user) void completions.refetch(); }}>{t('retry')}</Button></p> : !tasks.data?.length ? <p className="text-sm text-muted-foreground">{t('noTasks')}</p> : <div className="grid gap-3 lg:grid-cols-2">{tasks.data.map(task => {
      const done = !!completions.data?.some(c => c.task_id === task.id);
      return <article key={task.id} className="space-y-3 rounded-lg border bg-card p-4"><h3 className="break-words font-semibold">{task.title}</h3><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{task.description}</p><p className="flex items-center gap-2 text-sm font-semibold"><Coins className="h-4 w-4 text-primary" />{task.reward_coins} Farcoins · {task.min_seconds}s</p><p className="text-sm">{task.games.title}</p><PaidGameBadge paid={task.games.is_paid} price={task.games.price} /><div className="flex flex-wrap items-center gap-2">{user ? <><Button variant="outline" size="sm" disabled={busy === task.id || completions.isPending || !canCompleteTask(task.task_date, done)} onClick={() => { setStarted(null); setActive(task.id); }}><Gamepad2 />{t('playGame')}</Button><Button size="sm" disabled variant={done ? 'secondary' : 'default'}><Check />{done ? t('claimed') : t('claimCoins')}</Button></> : <Button asChild size="sm"><Link to="/auth">{t('signInTasks')}</Link></Button>}</div></article>;
    })}</div>}
    <Dialog open={!!selected} onOpenChange={open => { if (!open) { setActive(null); setStarted(null); } }}><DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl touch-pan-y overflow-y-auto overscroll-contain rounded-lg"><DialogTitle>{selected?.games.title}</DialogTitle><DialogDescription>{selected?.title} · {selected?.reward_coins} Farcoins</DialogDescription>
      {selected && <><PaidGameBadge paid={selected.games.is_paid} price={selected.games.price} />{selected.games.is_paid && <p className="text-sm text-muted-foreground">{t('mustBuy')}</p>}
      {started ? <iframe title={selected.games.title} src={`/embed/${encodeURIComponent(selected.games.slug)}`} className="aspect-video w-full rounded-md border" allow="autoplay; fullscreen; gamepad" allowFullScreen /> : <Button disabled={busy === selected.id} onClick={async () => {
        setBusy(selected.id);
        try { const { data, error } = await supabase.rpc('start_task_session', { _task_id: selected.id }); if (error) throw error; setStarted(data); setNow(Date.now()); }
        catch (error) { toast.error((error as Error).message); } finally { setBusy(null); }
      }}><Gamepad2 />{t('playGame')}</Button>}
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm" aria-live="polite">{done ? t('claimed') : left === null ? t('openFirst') : left > 0 ? `${left} ${t('secondsLeft')}` : t('readyClaim')}</p><Button disabled={busy === selected.id || completions.isPending || left !== 0 || !canCompleteTask(selected.task_date, done)} onClick={claim}><Coins />{done ? t('claimed') : t('claimCoins')}</Button></div></>}
    </DialogContent></Dialog>
  </section>;
}
