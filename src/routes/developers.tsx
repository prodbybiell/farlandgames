import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Code2, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { catKey } from '@/lib/games';
import { uploadSubmissionAsset, type Submission } from '@/lib/submissions';
import { blankGameDetails, gameDetailsFormFromRow, gameDetailsRow } from '@/lib/game-details';
import { uploadGameFolder } from '@/lib/game-folder';
import { GameDetailsFields } from '@/components/GameDetailsFields';
import { GameFolderPicker } from '@/components/GameFolderPicker';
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

const blank = { author_name: '', title: '', description: '', ...blankGameDetails, thumbnail_url: '', source_type: 'url', source_url: '', folder_path: null as string | null, folder_entry: null as string | null };

function Developers() {
  const { t } = usePrefs();
  const { user, ready } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [thumbMode, setThumbMode] = useState('url');
  const [thumb, setThumb] = useState<File | null>(null);
  const [html, setHtml] = useState<File | null>(null);
  const [folderFiles, setFolderFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const submissions = useQuery({ queryKey: ['submissions', user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return [];
    const { data, error } = await supabase.from('game_submissions').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  } });
  const set = <K extends keyof typeof blank>(key: K, value: (typeof blank)[K]) => setForm((current) => ({ ...current, [key]: value }));
  const reset = () => { setForm(blank); setEditId(null); setThumb(null); setHtml(null); setFolderFiles([]); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    try {
      const row = { ...form, ...gameDetailsRow(form), title: form.title.trim(), author_name: form.author_name.trim(), thumbnail_url: form.thumbnail_url || null };
      if (!row.title || !row.author_name) throw new Error(t('requiredFields'));
      if (thumbMode === 'file' && thumb) row.thumbnail_url = await uploadSubmissionAsset(thumb, user.id);
      if (form.source_type === 'html' && html) row.source_url = await uploadSubmissionAsset(html, user.id);
      if (form.source_type === 'folder' && folderFiles.length) {
        const folder = await uploadGameFolder(folderFiles, user.id);
        row.folder_path = folder.folderPath; row.folder_entry = folder.entry; row.source_url = folder.sourceUrl;
      }
      if (form.source_type !== 'folder') { row.folder_path = null; row.folder_entry = null; }
      if (!row.source_url) throw new Error(form.source_type === 'folder' ? t('gameFolder') : t('gameUrl'));
      const { error } = editId
        ? await supabase.from('game_submissions').update(row).eq('id', editId).eq('user_id', user.id)
        : await supabase.from('game_submissions').insert({ ...row, user_id: user.id });
      if (error) throw error;
      toast.success(t('submitted'));
      reset();
      await qc.invalidateQueries();
    } catch (error) { toast.error((error as Error).message); }
    setBusy(false);
  };
  const edit = (submission: Submission) => {
    setEditId(submission.id);
    setForm({ author_name: submission.author_name, title: submission.title, description: submission.description, ...gameDetailsFormFromRow(submission), thumbnail_url: submission.thumbnail_url ?? '', source_type: submission.source_type, source_url: submission.source_url, folder_path: submission.folder_path, folder_entry: submission.folder_entry });
    setThumbMode('url'); setThumb(null); setHtml(null); setFolderFiles([]);
    document.getElementById('submission-form')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const remove = async (id: string) => {
    if (!user || !confirm(t('confirmDelete'))) return;
    const { error } = await supabase.from('game_submissions').delete().eq('id', id).eq('user_id', user.id);
    if (error) toast.error(error.message);
    else { if (editId === id) reset(); await qc.invalidateQueries(); }
  };

  return <div className="mx-auto max-w-4xl space-y-8">
    <header><Code2 className="mb-3 h-9 w-9 text-cyan" /><h1 className="font-display text-3xl font-bold">{t('developerPortal')}</h1><p className="mt-2 text-muted-foreground">{t('reviewNotice')}</p></header>
    {!ready ? <p>{t('loading')}</p> : !user ? <Button asChild><Link to="/auth">{t('signInSubmit')}</Link></Button> : <>
      <form id="submission-form" onSubmit={save} className="space-y-5 border-y py-6">
        <h2 className="text-xl font-semibold">{editId ? t('editGame') : t('submitGame')}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="author">{t('authorName')}</Label><Input id="author" required maxLength={80} value={form.author_name} onChange={(event) => set('author_name', event.target.value)} /></div>
          <div><Label htmlFor="title">{t('title')}</Label><Input id="title" required maxLength={160} value={form.title} onChange={(event) => set('title', event.target.value)} /></div>
        </div>
        <div><Label htmlFor="description">{t('description')}</Label><Textarea id="description" rows={4} value={form.description} onChange={(event) => set('description', event.target.value)} /></div>
        <GameDetailsFields idPrefix="developer-game" value={form} onChange={(details) => setForm((current) => ({ ...current, ...details }))} />
        <div className="space-y-2">
          <Label htmlFor="cover">{t('thumbnail')}</Label>
          <Tabs value={thumbMode} onValueChange={setThumbMode}><TabsList><TabsTrigger value="url">{t('imageUrl')}</TabsTrigger><TabsTrigger value="file">{t('uploadFile')}</TabsTrigger></TabsList></Tabs>
          {thumbMode === 'url' ? <Input id="cover" type="url" value={form.thumbnail_url} onChange={(event) => set('thumbnail_url', event.target.value)} /> : <Input id="cover" type="file" accept="image/*" onChange={(event) => setThumb(event.target.files?.[0] ?? null)} />}
        </div>
        <div className="space-y-2">
          <Label htmlFor="source">{t('sourceType')}</Label>
          <Tabs value={form.source_type} onValueChange={(value) => { setForm((current) => ({ ...current, source_type: value, source_url: value === 'folder' ? current.source_url : '' })); setHtml(null); setFolderFiles([]); }}>
            <TabsList className="max-w-full flex-wrap"><TabsTrigger value="url">{t('external')}</TabsTrigger><TabsTrigger value="html">{t('htmlFile')}</TabsTrigger><TabsTrigger value="folder">{t('gameFolder')}</TabsTrigger></TabsList>
          </Tabs>
          {form.source_type === 'url' ? <Input id="source" type="url" required value={form.source_url} onChange={(event) => set('source_url', event.target.value)} /> : form.source_type === 'html' ? <>
            <Input id="source" type="file" accept=".html,text/html" required={!form.source_url} onChange={(event) => setHtml(event.target.files?.[0] ?? null)} />
            {form.source_url && <p className="text-sm text-muted-foreground">{t('fileAttached')}</p>}
          </> : <GameFolderPicker id="developer-game-folder" files={folderFiles} onChange={setFolderFiles} hasExistingFolder={!!form.folder_path} />}
        </div>
        <div className="flex gap-2"><Button disabled={busy} type="submit">{busy ? t('loading') : t('sendReview')}</Button>{editId && <Button variant="outline" type="button" onClick={reset}>{t('cancel')}</Button>}</div>
      </form>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">{t('mySubmissions')}</h2>
        {submissions.isPending ? <p>{t('loading')}</p> : submissions.error ? <p role="alert">{submissions.error.message}</p> : !submissions.data?.length ? <p className="text-muted-foreground">{t('noSubmissions')}</p> : submissions.data.map((submission) => <article key={submission.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4">
          <div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{submission.title}</h3><p className="text-sm text-muted-foreground">{t('by')}: {submission.author_name}</p><p className="text-xs text-muted-foreground">{submission.categories.map((category) => t(catKey(category))).join(', ')}</p><span className="text-sm text-cyan">{t(submission.status as 'pending' | 'approved' | 'rejected')}</span></div>
          <Button size="icon" variant="outline" aria-label={`${t('edit')} ${submission.title}`} onClick={() => edit(submission)}><Pencil /></Button>
          <Button size="icon" variant="outline" aria-label={`${t('delete')} ${submission.title}`} onClick={() => remove(submission.id)}><Trash2 /></Button>
        </article>)}
      </section>
    </>}
  </div>;
}
