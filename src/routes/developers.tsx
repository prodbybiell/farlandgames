import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Code2, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { CATEGORIES, catKey } from '@/lib/games';
import { uploadSubmissionAsset, type Submission } from '@/lib/submissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const Route = createFileRoute('/developers')({
  head: () => ({ meta: [
    { title: 'Developer Portal — FarlandGames' },
    { name: 'description', content: 'Submit your browser games for review and manage your FarlandGames submissions.' },
    { property: 'og:title', content: 'Developer Portal — FarlandGames' },
    { property: 'og:description', content: 'Submit and manage your games on FarlandGames.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }), component: Developers,
});
const blank = { author_name: '', title: '', description: '', category: 'action', thumbnail_url: '', source_type: 'url', source_url: '' };
function Developers() {
  const { t } = usePrefs();
  const { user, ready } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [thumbMode, setThumbMode] = useState('url');
  const [thumb, setThumb] = useState<File | null>(null);
  const [html, setHtml] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const submissions = useQuery({ queryKey: ['submissions', user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return [];
    const { data, error } = await supabase.from('game_submissions').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  } });
  const set = (key: keyof typeof blank, value: string) => setForm(f => ({ ...f, [key]: value }));
  const reset = () => { setForm(blank); setEditId(null); setThumb(null); setHtml(null); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user) return;
    setBusy(true);
    try {
      const row = { ...form, title: form.title.trim(), author_name: form.author_name.trim(), thumbnail_url: form.thumbnail_url || null };
      if (!row.title || !row.author_name) throw new Error(t('requiredFields'));
      if (thumbMode === 'file' && thumb) row.thumbnail_url = await uploadSubmissionAsset(thumb, user.id);
      if (form.source_type === 'html' && html) row.source_url = await uploadSubmissionAsset(html, user.id);
      if (!row.source_url) throw new Error(t('gameUrl'));
      const { error } = editId ? await supabase.from('game_submissions').update(row).eq('id', editId).eq('user_id', user.id) : await supabase.from('game_submissions').insert({ ...row, user_id: user.id });
      if (error) throw error;
      toast.success(t('submitted')); reset(); await qc.invalidateQueries();
    } catch (err) { toast.error((err as Error).message); }
    setBusy(false);
  };
  const edit = (s: Submission) => {
    setEditId(s.id); setForm({ author_name: s.author_name, title: s.title, description: s.description, category: s.category, thumbnail_url: s.thumbnail_url ?? '', source_type: s.source_type, source_url: s.source_url });
    setThumbMode('url'); setThumb(null); setHtml(null); window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (id: string) => {
    if (!user || !confirm(t('confirmDelete'))) return;
    const { error } = await supabase.from('game_submissions').delete().eq('id', id).eq('user_id', user.id);
    if (error) toast.error(error.message); else { if (editId === id) reset(); await qc.invalidateQueries(); }
  };
  return <div className="mx-auto max-w-4xl space-y-8">
    <header><Code2 className="mb-3 h-9 w-9 text-cyan" /><h1 className="font-display text-3xl font-bold">{t('developerPortal')}</h1><p className="mt-2 text-muted-foreground">{t('reviewNotice')}</p></header>
    {!ready ? <p>{t('loading')}</p> : !user ? <Button asChild><Link to="/auth">{t('signInSubmit')}</Link></Button> : <>
      <form onSubmit={save} className="space-y-5 border-y py-6">
        <h2 className="text-xl font-semibold">{editId ? t('editGame') : t('submitGame')}</h2>
        <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="author">{t('authorName')}</Label><Input id="author" required maxLength={80} value={form.author_name} onChange={e => set('author_name', e.target.value)} /></div><div><Label htmlFor="title">{t('title')}</Label><Input id="title" required maxLength={160} value={form.title} onChange={e => set('title', e.target.value)} /></div></div>
        <div><Label htmlFor="category">{t('category')}</Label><select id="category" value={form.category} onChange={e => set('category', e.target.value)} className="h-10 w-full rounded-md border bg-background px-3">{CATEGORIES.map(c => <option key={c} value={c}>{t(catKey(c))}</option>)}</select></div>
        <div><Label htmlFor="description">{t('description')}</Label><Textarea id="description" rows={4} value={form.description} onChange={e => set('description', e.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="cover">{t('thumbnail')}</Label><Tabs value={thumbMode} onValueChange={setThumbMode}><TabsList><TabsTrigger value="url">{t('imageUrl')}</TabsTrigger><TabsTrigger value="file">{t('uploadFile')}</TabsTrigger></TabsList></Tabs>{thumbMode === 'url' ? <Input id="cover" type="url" value={form.thumbnail_url} onChange={e => set('thumbnail_url', e.target.value)} /> : <Input id="cover" type="file" accept="image/*" onChange={e => setThumb(e.target.files?.[0] ?? null)} />}</div>
        <div className="space-y-2"><Label htmlFor="source">{t('sourceType')}</Label><Tabs value={form.source_type} onValueChange={v => { setForm(f => ({ ...f, source_type: v, source_url: '' })); setHtml(null); }}><TabsList className="max-w-full"><TabsTrigger value="url">{t('external')}</TabsTrigger><TabsTrigger value="html">{t('htmlFile')}</TabsTrigger></TabsList></Tabs>{form.source_type === 'url' ? <Input id="source" type="url" required value={form.source_url} onChange={e => set('source_url', e.target.value)} /> : <><Input id="source" type="file" accept=".html,text/html" required={!form.source_url} onChange={e => setHtml(e.target.files?.[0] ?? null)} />{form.source_url && <p className="text-sm text-muted-foreground">{t('fileAttached')}</p>}</>}</div>
        <div className="flex gap-2"><Button disabled={busy} type="submit">{busy ? t('loading') : t('sendReview')}</Button>{editId && <Button variant="outline" type="button" onClick={reset}>{t('cancel')}</Button>}</div>
      </form>
      <section className="space-y-4"><h2 className="text-xl font-semibold">{t('mySubmissions')}</h2>{submissions.isPending ? <p>{t('loading')}</p> : submissions.error ? <p role="alert">{submissions.error.message}</p> : !submissions.data?.length ? <p className="text-muted-foreground">{t('noSubmissions')}</p> : submissions.data.map(s => <article key={s.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4"><div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{s.title}</h3><p className="text-sm text-muted-foreground">{t('by')}: {s.author_name}</p><span className="text-sm text-cyan">{t(s.status as 'pending' | 'approved' | 'rejected')}</span></div><Button size="icon" variant="outline" aria-label={`${t('edit')} ${s.title}`} onClick={() => edit(s)}><Pencil /></Button><Button size="icon" variant="outline" aria-label={`${t('delete')} ${s.title}`} onClick={() => remove(s.id)}><Trash2 /></Button></article>)}</section>
    </>}
  </div>;
}