import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { backgroundOptions, type Background } from '@/lib/backgrounds';
import { usePrefs } from '@/lib/i18n';
import { BackgroundImage } from './BackgroundImage';

export function BackgroundAdmin() {
  const { t } = usePrefs();
  const qc = useQueryClient();
  const backgrounds = useQuery(backgroundOptions(true));
  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [published, setPublished] = useState(true);
  const [adminOnly, setAdminOnly] = useState(false);
  const [creatorOnly, setCreatorOnly] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [bannerId, setBannerId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['backgrounds'] });
  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !name.trim()) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) { toast.error(t('backgroundFileError')); return; }
    const form = event.currentTarget;
    setBusy(true);
    const path = `${crypto.randomUUID()}/${file.name.replace(/[^\w.-]/g, '_')}`;
    try {
      const { error: uploadError } = await supabase.storage.from('site-backgrounds').upload(path, file);
      if (uploadError) throw uploadError;
      const { error } = await supabase.from('site_backgrounds').insert({ name: name.trim(), image_path: path, published, admin_only: adminOnly, creator_only: creatorOnly });
      if (error) { await supabase.storage.from('site-backgrounds').remove([path]); throw error; }
      setName(''); setFile(null); form.reset(); await refresh(); toast.success(t('saved'));
    } catch (error) { toast.error((error as Error).message); }
    finally { setBusy(false); }
  };
  const toggle = async (bg: Background, value: boolean, field: 'published' | 'admin_only' | 'creator_only' = 'published') => {
    setBusy(true);
    const changes = field === 'published' ? { published: value } : field === 'admin_only' ? { admin_only: value } : { creator_only: value };
    const { error } = await supabase.from('site_backgrounds').update(changes).eq('id', bg.id);
    if (error) toast.error(error.message); else await refresh();
    setBusy(false);
  };
  const remove = async (bg: Background) => {
    if (!confirm(t('deleteBackgroundConfirm'))) return;
    setBusy(true);
    const { error } = await supabase.from('site_backgrounds').delete().eq('id', bg.id);
    if (error) toast.error(error.message);
    else {
      const { error: storageError } = await supabase.storage.from('site-backgrounds').remove([bg.image_path]);
      if (storageError) toast.error(storageError.message);
      await refresh();
    }
    setBusy(false);
  };
  return <section className="space-y-5 border-b pb-8">
    <h2 className="text-xl font-bold">{t('manageBackgrounds')}</h2>
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1"><Label htmlFor="background-name">{t('backgroundName')}</Label><Input id="background-name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="background-file">{t('backgroundImage')}</Label><Input id="background-file" type="file" required accept="image/png,image/jpeg,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} /></div>
      <div className="flex items-center gap-2"><Switch id="background-published" checked={published} onCheckedChange={setPublished} /><Label htmlFor="background-published">{t('published')}</Label><Switch id="background-admin-only" checked={adminOnly} onCheckedChange={setAdminOnly} /><Label htmlFor="background-admin-only">Só admins</Label></div>
      <div className="flex items-center gap-2"><Switch id="background-creator-only" checked={creatorOnly} onCheckedChange={setCreatorOnly} /><Label htmlFor="background-creator-only">Exclusivo para Content Creator (trocável)</Label></div>
      <Button type="submit" disabled={busy} className="sm:justify-self-end"><Upload />{busy ? t('loading') : t('save')}</Button>
    </form>
    {backgrounds.isError && <Button variant="outline" onClick={() => backgrounds.refetch()}>{t('retry')}</Button>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {backgrounds.data?.map(bg => <article key={bg.id} className="overflow-hidden rounded-lg border bg-card">
        <BackgroundImage path={bg.image_path} alt={bg.name} loading="lazy" className="aspect-video w-full object-cover" />
        <div className="space-y-3 p-3"><p className="break-words font-semibold">{bg.name}</p><div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><Switch id={`bg-${bg.id}`} checked={bg.published} disabled={busy} onCheckedChange={v => toggle(bg, v)} /><Label htmlFor={`bg-${bg.id}`}>{bg.published ? t('published') : t('hiddenDraft')}</Label></div>
          <div className="flex items-center gap-2"><Switch id={`bga-${bg.id}`} checked={bg.admin_only} disabled={busy} onCheckedChange={v => toggle(bg, v, 'admin_only')} /><Label htmlFor={`bga-${bg.id}`}>Só admins</Label></div>
          <div className="flex items-center gap-2"><Switch id={`bgc-${bg.id}`} checked={!!bg.creator_only} disabled={busy} onCheckedChange={v => toggle(bg, v, 'creator_only')} /><Label htmlFor={`bgc-${bg.id}`}>Exclusivo Content Creator</Label></div>
          <Button variant="ghost" size="icon" disabled={busy} aria-label={`${t('delete')} ${bg.name}`} title={t('delete')} onClick={() => remove(bg)}><Trash2 /></Button>
        </div></div>
      </article>)}
    </div>
    {backgrounds.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('noBackgrounds')}</p>}
    <form className="space-y-3 rounded-lg border p-4" onSubmit={async e => { e.preventDefault(); setBusy(true); try { const { error } = await supabase.rpc('admin_grant_banner_copies', { _username: recipient.trim(), _banner_id: bannerId, _quantity: quantity }); if (error) throw error; await qc.invalidateQueries(); toast.success('Cópias distribuídas'); } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível distribuir'); } finally { setBusy(false); } }}>
      <h3 className="font-semibold">Distribuir cópias de banner exclusivo</h3><p className="text-sm text-muted-foreground">O jogador pode possuir mais de duas cópias do mesmo banner e trocá-las. Apenas Content Creators ou superiores recebem banners exclusivos.</p>
      <div className="grid gap-3 sm:grid-cols-3"><div className="space-y-1"><Label htmlFor="banner-recipient">Nome do jogador</Label><Input id="banner-recipient" required value={recipient} onChange={e => setRecipient(e.target.value)} /></div><div className="space-y-1"><Label htmlFor="banner-grant">Banner exclusivo</Label><select id="banner-grant" required className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={bannerId} onChange={e => setBannerId(e.target.value)}><option value="">Escolher banner</option>{backgrounds.data?.filter(b => b.published && b.creator_only && !b.admin_only).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div><div className="space-y-1"><Label htmlFor="banner-quantity">Quantidade de cópias</Label><Input id="banner-quantity" required type="number" min={1} max={10000} step={1} value={quantity} onChange={e => setQuantity(Number(e.target.value))} /></div></div><Button disabled={busy}>Distribuir cópias</Button>
    </form>
  </section>;
}