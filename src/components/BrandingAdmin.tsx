import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useSiteBranding, validBrandColor } from '@/lib/site-branding';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { BrandImage } from './BrandImage';

export function BrandingAdmin() {
  const branding = useSiteBranding();
  const qc = useQueryClient();
  const [color, setColor] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = color ?? branding.data?.color ?? '';
  const save = async () => {
    setBusy(true);
    try {
      let mascot = branding.data?.mascot || '/mascote.png';
      if (file) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024 || file.size === 0) throw new Error('Envie uma imagem PNG, JPG ou WebP de até 5 MB.');
        const path = `thumbs/brand-${crypto.randomUUID()}.${file.type.split('/')[1]}`;
        const result = await supabase.storage.from('game-assets').upload(path, file, { contentType: file.type });
        if (result.error) throw result.error;
        const signed = await supabase.storage.from('game-assets').createSignedUrl(path, 60*60*24*365*10);
        if (signed.error) throw signed.error;
        mascot = signed.data.signedUrl;
      }
      const { error } = await supabase.from('site_texts').upsert([
        { text_key: 'branding_mascot_url', lang: 'en', content: mascot },
        { text_key: 'branding_color', lang: 'en', content: validBrandColor(chosen) },
      ]);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ['site-branding'] });
      setFile(null);
      toast.success('Aparência salva.');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
    finally { setBusy(false); }
  };
  return <section className="space-y-4 rounded-2xl border bg-card p-5">
    <h2 className="text-xl font-bold">Mascote e cor da marca</h2>
    <p className="text-sm text-muted-foreground">A cor personaliza o mascote e o nome originais. Os visitantes também podem escolher um dos temas com imagens no seletor do site.</p>
    <div className="flex items-center gap-0"><BrandImage src={branding.data?.mascot || '/mascote.png'} color={chosen} alt="Prévia do mascote" width={72} height={72} className="h-16 w-16 object-contain" /><BrandImage src="/farlandgamesname.png" color={chosen} alt="Prévia FarlandGames" className="h-12 max-w-56 object-contain" /></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="brand-mascot">Enviar mascote (PNG, JPG ou WebP)</Label><Input id="brand-mascot" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={event => setFile(event.target.files?.[0] ?? null)} /></div>
      <div className="space-y-2"><Label htmlFor="brand-color">Cor do mascote e do nome</Label><Input id="brand-color" type="color" value={chosen || '#ffffff'} disabled={busy} onChange={event => setColor(event.target.value)} /></div>
    </div>
    <div className="flex flex-wrap gap-2"><Button disabled={busy || branding.isPending || branding.isError} onClick={() => void save()}>Salvar aparência</Button><Button variant="outline" disabled={busy} onClick={() => setColor('')}>Usar cores originais</Button></div>
    {branding.isError && <p role="alert">Não foi possível carregar a aparência. <Button variant="outline" onClick={() => void branding.refetch()}>Tentar novamente</Button></p>}
  </section>;
}
