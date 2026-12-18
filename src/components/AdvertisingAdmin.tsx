import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import type { AdWithGame } from '@/lib/advertising';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const emptyForm = {
  name: '',
  imageUrl: '',
  targetUrl: '',
  gameId: '',
  placement: 'both',
  published: true,
};

async function uploadAdImage(file: File) {
  const path = `ads/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`;
  const { error } = await supabase.storage.from('game-assets').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data, error: signError } = await supabase.storage.from('game-assets').createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (signError) throw signError;
  return { path, url: data.signedUrl };
}

export function AdvertisingAdmin() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [imageMode, setImageMode] = useState<'file' | 'url'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const ads = useQuery({
    queryKey: ['site-ads', 'admin'],
    queryFn: async (): Promise<AdWithGame[]> => {
      const { data, error } = await supabase
        .from('site_ads')
        .select('*, game:games!site_ads_game_id_fkey(slug, title)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const games = useQuery({
    queryKey: ['site-ads', 'game-options'],
    queryFn: async () => {
      const { data, error } = await supabase.from('games').select('id, title').order('title').limit(500);
      if (error) throw error;
      return data;
    },
  });

  const reset = () => {
    setForm(emptyForm);
    setEditId(null);
    setImagePath(null);
    setFile(null);
    setImageMode('file');
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.gameId && !form.targetUrl.trim()) {
      toast.error('Escolha um jogo ou indique um link de destino.');
      return;
    }
    if (imageMode === 'file' && !file && !form.imageUrl) {
      toast.error('Envie uma imagem para o banner.');
      return;
    }
    setBusy(true);
    try {
      let nextImage = { path: imagePath, url: form.imageUrl.trim() };
      if (imageMode === 'file' && file) nextImage = await uploadAdImage(file);
      const values = {
        name: form.name.trim(),
        image_url: nextImage.url,
        image_path: nextImage.path,
        game_id: form.gameId || null,
        target_url: form.targetUrl.trim() || null,
        placement: form.placement,
        published: form.published,
        updated_at: new Date().toISOString(),
      };
      const result = editId
        ? await supabase.from('site_ads').update(values).eq('id', editId)
        : await supabase.from('site_ads').insert({ ...values, created_by: user?.id ?? null });
      if (result.error) throw result.error;
      await qc.invalidateQueries({ queryKey: ['site-ads'] });
      toast.success(editId ? 'Anúncio atualizado.' : 'Anúncio criado.');
      reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível guardar o anúncio.');
    } finally {
      setBusy(false);
    }
  };

  const edit = (ad: AdWithGame) => {
    setEditId(ad.id);
    setForm({ name: ad.name, imageUrl: ad.image_url, targetUrl: ad.target_url ?? '', gameId: ad.game_id ?? '', placement: ad.placement, published: ad.published });
    setImagePath(ad.image_path);
    setImageMode('url');
    setFile(null);
  };

  const remove = async (ad: AdWithGame) => {
    if (!confirm(`Apagar o anúncio “${ad.name}”?`)) return;
    setBusy(true);
    const { error } = await supabase.from('site_ads').delete().eq('id', ad.id);
    if (error) toast.error(error.message);
    else {
      if (ad.image_path) await supabase.storage.from('game-assets').remove([ad.image_path]);
      await qc.invalidateQueries({ queryKey: ['site-ads'] });
      toast.success('Anúncio apagado.');
    }
    setBusy(false);
  };

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="text-xl font-bold">Anúncios do FarlandGames</h2>
        <p className="mt-1 text-sm text-muted-foreground">Crie banners próprios. Eles aparecem abaixo de cada categoria/secção da Home ou abaixo do conteúdo do jogo, nunca dentro do player.</p>
      </div>
      <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1"><Label htmlFor="ad-name">Nome do anúncio</Label><Input id="ad-name" required maxLength={100} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="space-y-1"><Label htmlFor="ad-game">Jogo indicado (opcional)</Label><select id="ad-game" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.gameId} onChange={e => setForm(f => ({ ...f, gameId: e.target.value }))}><option value="">Nenhum jogo</option>{games.data?.map(game => <option key={game.id} value={game.id}>{game.title}</option>)}</select></div>
        <div className="space-y-2 md:col-span-2">
          <Label>Banner (imagem ou link)</Label>
          <Tabs value={imageMode} onValueChange={value => setImageMode(value as 'file' | 'url')}><TabsList><TabsTrigger value="file">Enviar imagem</TabsTrigger><TabsTrigger value="url">Link da imagem</TabsTrigger></TabsList></Tabs>
          {imageMode === 'file' ? <Input aria-label="Imagem do banner" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} /> : <Input aria-label="Link da imagem do banner" required type="url" placeholder="https://..." value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} />}
        </div>
        <div className="space-y-1"><Label htmlFor="ad-target">Link externo (usado se não houver jogo)</Label><Input id="ad-target" type="url" required={!form.gameId} placeholder="https://..." value={form.targetUrl} onChange={e => setForm(f => ({ ...f, targetUrl: e.target.value }))} /></div>
        <div className="space-y-1"><Label htmlFor="ad-placement">Onde aparece</Label><select id="ad-placement" className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={form.placement} onChange={e => setForm(f => ({ ...f, placement: e.target.value }))}><option value="both">Home e páginas de jogos</option><option value="home">Apenas Home</option><option value="game">Apenas páginas de jogos</option></select></div>
        <div className="flex items-center gap-2 md:col-span-2"><Switch id="ad-published" checked={form.published} onCheckedChange={published => setForm(f => ({ ...f, published }))} /><Label htmlFor="ad-published">Publicado</Label></div>
        <div className="flex flex-wrap gap-2 md:col-span-2"><Button disabled={busy}><Upload />{busy ? 'A guardar…' : editId ? 'Guardar anúncio' : 'Criar anúncio'}</Button>{editId && <Button type="button" variant="outline" onClick={reset}>Cancelar</Button>}</div>
      </form>
      {ads.isError && <p role="alert">Não foi possível carregar os anúncios. <Button variant="outline" onClick={() => void ads.refetch()}>Tentar novamente</Button></p>}
      <div className="divide-y rounded-xl border">
        {ads.data?.map(ad => <article key={ad.id} className="grid gap-3 p-3 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center">
          <img src={ad.image_url} alt="" loading="lazy" width={1200} height={300} className="aspect-[4/1] w-full rounded-md object-cover sm:w-[120px]" />
          <div className="min-w-0"><p className="truncate font-semibold">{ad.name}</p><p className="text-xs text-muted-foreground">{ad.published ? 'Publicado' : 'Oculto'} · {ad.game?.title ?? ad.target_url}</p></div>
          <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => edit(ad)}><Pencil />Editar</Button><Button size="sm" variant="destructive" disabled={busy} onClick={() => void remove(ad)}><Trash2 />Apagar</Button></div>
        </article>)}
      </div>
      {ads.data?.length === 0 && <p className="text-sm text-muted-foreground">Ainda não há anúncios.</p>}
    </section>
  );
}
