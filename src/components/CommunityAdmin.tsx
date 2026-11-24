import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePrefs } from '@/lib/i18n';
import { utcDay } from '@/lib/community';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
const emptyNews = { title: '', body: '', published: true };
const emptyTask = () => ({ title: '', description: '', task_date: utcDay(), game_id: '' });
export function CommunityAdmin() {
  const { t } = usePrefs(); const qc = useQueryClient();
  const [news, setNews] = useState(emptyNews); const [newsId, setNewsId] = useState<string | null>(null);
  const [task, setTask] = useState(emptyTask); const [taskId, setTaskId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const updates = useQuery({ queryKey: ['admin-news'], queryFn: async () => { const { data, error } = await supabase.from('site_news').select('*').order('created_at', { ascending: false }); if (error) throw error; return data ?? []; } });
  const tasks = useQuery({ queryKey: ['admin-tasks'], queryFn: async () => { const { data, error } = await supabase.from('daily_tasks').select('*').order('task_date', { ascending: false }); if (error) throw error; return data ?? []; } });
  const games = useQuery({ queryKey: ['task-games'], queryFn: async () => { const { data, error } = await supabase.from('games').select('id,title').eq('published', true).order('title'); if (error) throw error; return data ?? []; } });
  const saveNews = async (e: React.FormEvent) => {
    e.preventDefault(); if (!news.title.trim() || !news.body.trim()) return; setBusy(true);
    const row = { ...news, title: news.title.trim(), body: news.body.trim() };
    const { error } = newsId ? await supabase.from('site_news').update(row).eq('id', newsId) : await supabase.from('site_news').insert(row);
    if (error) toast.error(error.message); else { setNews(emptyNews); setNewsId(null); toast.success(t('saved')); await qc.invalidateQueries({ queryKey: ['admin-news'] }); await qc.invalidateQueries({ queryKey: ['latest-news'] }); } setBusy(false);
  };
  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault(); if (!task.title.trim() || !task.game_id) return; setBusy(true);
    const row = { ...task, title: task.title.trim() };
    const { error } = taskId ? await supabase.from('daily_tasks').update(row).eq('id', taskId) : await supabase.from('daily_tasks').insert(row);
    if (error) toast.error(error.message); else { setTask(emptyTask()); setTaskId(null); toast.success(t('saved')); await qc.invalidateQueries({ queryKey: ['admin-tasks'] }); await qc.invalidateQueries({ queryKey: ['daily-tasks'] }); } setBusy(false);
  };
  const remove = async (table: 'site_news' | 'daily_tasks', id: string) => {
    if (!confirm(t('confirmCommunityDelete'))) return; const { error } = await supabase.from(table).delete().eq('id', id); if (error) toast.error(error.message); else { if (table === 'site_news' && id === newsId) { setNewsId(null); setNews(emptyNews); } if (table === 'daily_tasks' && id === taskId) { setTaskId(null); setTask(emptyTask()); } await qc.invalidateQueries(); }
  };
  return <div className="grid gap-8 border-b pb-8 xl:grid-cols-2">
    <section className="min-w-0 space-y-4"><h2 className="text-xl font-bold">{t('manageNews')}</h2>
      <form onSubmit={saveNews} className="space-y-3">
        <div className="space-y-1"><Label htmlFor="news-title">{t('newsTitle')}</Label><Input id="news-title" required maxLength={120} value={news.title} onChange={e => setNews({ ...news, title: e.target.value })} /></div>
        <div className="space-y-1"><Label htmlFor="news-body">{t('newsBody')}</Label><Textarea id="news-body" required maxLength={5000} rows={4} value={news.body} onChange={e => setNews({ ...news, body: e.target.value })} /></div>
        <div className="flex items-center gap-2"><Switch id="news-published" checked={news.published} onCheckedChange={published => setNews({ ...news, published })} /><Label htmlFor="news-published">{t('published')}</Label></div>
        <div className="flex gap-2"><Button disabled={busy} type="submit">{t('save')}</Button>{newsId && <Button type="button" variant="outline" onClick={() => { setNews(emptyNews); setNewsId(null); }}>{t('cancel')}</Button>}</div>
      </form>
      {updates.isError ? <p>{t('loadError')}</p> : updates.isPending ? <p>{t('loading')}</p> : !updates.data.length ? <p className="text-sm text-muted-foreground">{t('noNews')}</p> : <div className="divide-y">{updates.data.map(n => <div className="flex items-center gap-2 py-3" key={n.id}><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.created_at.slice(0, 10)} · {n.published ? t('published') : '—'}</p></div><Button size="icon" variant="ghost" title={t('edit')} aria-label={t('edit')} onClick={() => { setNewsId(n.id); setNews({ title: n.title, body: n.body, published: n.published }); }}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" title={t('delete')} aria-label={t('delete')} onClick={() => remove('site_news', n.id)}><Trash2 className="h-4 w-4" /></Button></div>)}</div>}
    </section>
    <section className="min-w-0 space-y-4"><h2 className="text-xl font-bold">{t('dailyTasks')}</h2>
      <form onSubmit={saveTask} className="space-y-3">
        <div className="space-y-1"><Label htmlFor="task-title">{t('taskTitle')}</Label><Input id="task-title" required maxLength={120} value={task.title} onChange={e => setTask({ ...task, title: e.target.value })} /></div>
        <div className="space-y-1"><Label htmlFor="task-description">{t('taskDescription')}</Label><Textarea id="task-description" maxLength={2000} value={task.description} onChange={e => setTask({ ...task, description: e.target.value })} /></div>
        <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label htmlFor="task-date">{t('taskDate')}</Label><Input id="task-date" type="date" required value={task.task_date} onChange={e => setTask({ ...task, task_date: e.target.value })} /></div><div className="space-y-1"><Label htmlFor="task-game">{t('taskGame')}</Label><select id="task-game" required className="h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm" value={task.game_id} onChange={e => setTask({ ...task, game_id: e.target.value })}><option value="">—</option>{games.data?.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select></div></div>
        {games.isError && <p className="text-sm text-muted-foreground">{t('loadError')}</p>}
        <div className="flex gap-2"><Button disabled={busy || !games.data?.length} type="submit">{t('save')}</Button>{taskId && <Button type="button" variant="outline" onClick={() => { setTask(emptyTask()); setTaskId(null); }}>{t('cancel')}</Button>}</div>
      </form>
      {tasks.isError ? <p>{t('loadError')}</p> : tasks.isPending ? <p>{t('loading')}</p> : !tasks.data.length ? <p className="text-sm text-muted-foreground">{t('noTasks')}</p> : <div className="max-h-96 divide-y overflow-y-auto">{tasks.data.map(n => <div className="flex items-center gap-2 py-3" key={n.id}><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.task_date}</p></div><Button size="icon" variant="ghost" title={t('edit')} aria-label={t('edit')} onClick={() => { setTaskId(n.id); setTask({ title: n.title, description: n.description, task_date: n.task_date, game_id: n.game_id }); }}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" title={t('delete')} aria-label={t('delete')} onClick={() => remove('daily_tasks', n.id)}><Trash2 className="h-4 w-4" /></Button></div>)}</div>}
    </section>
  </div>;
}
