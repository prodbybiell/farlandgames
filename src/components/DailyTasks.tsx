import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Gamepad2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { utcDay, canCompleteTask } from '@/lib/community';
import { Button } from '@/components/ui/button';
export function DailyTasks() {
  const { t } = usePrefs(); const { user } = useAuth(); const qc = useQueryClient();
  const [day, setDay] = useState(utcDay()); const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { const timer = setInterval(() => setDay(utcDay()), 30000); return () => clearInterval(timer); }, []);
  const tasks = useQuery({ queryKey: ['daily-tasks', day], queryFn: async () => {
    const { data, error } = await supabase.from('daily_tasks').select('*, games!inner(title,slug,published)').eq('task_date', day).eq('games.published', true).order('created_at');
    if (error) throw error; return data ?? [];
  }});
  const completions = useQuery({ queryKey: ['task-completions', user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return []; const { data, error } = await supabase.from('task_completions').select('task_id').eq('user_id', user.id); if (error) throw error; return data ?? [];
  }});
  return <section className="space-y-4 border-b pb-6">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">{t('dailyTasks')}</h2><span className="text-xs text-muted-foreground">{t('todayUtc')}</span></div>
    {tasks.isPending ? <p>{t('loading')}</p> : tasks.isError || completions.isError ? <p className="text-sm text-muted-foreground">{t('loadError')} <Button variant="ghost" onClick={() => { void tasks.refetch(); if (user) void completions.refetch(); }}>{t('retry')}</Button></p> : !tasks.data?.length ? <p className="text-sm text-muted-foreground">{t('noTasks')}</p> : <div className="grid gap-3 lg:grid-cols-2">{tasks.data.map(task => {
      const done = !!completions.data?.some(c => c.task_id === task.id);
      return <article key={task.id} className="space-y-3 rounded-lg border bg-card p-4"><h3 className="break-words font-semibold">{task.title}</h3><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{task.description}</p><div className="flex flex-wrap items-center gap-2"><Button asChild variant="outline" size="sm"><Link to="/game/$slug" params={{ slug: task.games.slug }}><Gamepad2 />{task.games.title}</Link></Button>{user ? <Button size="sm" variant={done ? 'secondary' : 'default'} disabled={busy === task.id || completions.isPending || !canCompleteTask(task.task_date, done)} onClick={async () => {
        setBusy(task.id); const { error } = await supabase.from('task_completions').insert({ task_id: task.id, user_id: user.id }); if (error) toast.error(error.message); else await qc.invalidateQueries({ queryKey: ['task-completions'] }); setBusy(null);
      }}><Check />{done ? t('completedTask') : t('completeTask')}</Button> : <Button asChild size="sm"><Link to="/auth">{t('signInTasks')}</Link></Button>}</div><p className="text-xs text-muted-foreground">{t('taskSelfReported')}</p></article>;
    })}</div>}
  </section>;
}
