import { useState } from 'react';
import { toast } from 'sonner';
import { useSiteTheme } from '@/lib/site-theme';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { BrandImage } from './BrandImage';

export function BrandingAdmin() {
  const { personalBrand, saveBrand, chooseTheme } = useSiteTheme();
  const [color, setColor] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = color ?? personalBrand.color;
  const save = async () => {
    setBusy(true);
    try {
      let mascot = personalBrand.mascot;
      if (file) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || !file.size || file.size > 1024 * 1024) throw new Error('Envie uma imagem PNG, JPG ou WebP de até 1 MB.');
        mascot = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Não foi possível ler a imagem.')); reader.readAsDataURL(file); });
      }
      saveBrand({ color: chosen, mascot }); setFile(null);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível salvar alterações neste dispositivo.'); }
    finally { setBusy(false); }
  };
  return <section className="space-y-4 rounded-2xl border bg-card p-5">
    <h2 className="text-xl font-bold">Mascote e cor neste dispositivo</h2>
    <p className="text-sm text-muted-foreground">Estas escolhas são pessoais: não alteram o site para outras pessoas e não são enviadas ao Lovable Cloud. Publicações de jogos e avisos continuam separadas.</p>
    <div className="flex items-center gap-0"><BrandImage src={personalBrand.mascot || '/mascote.png'} color={chosen} alt="Prévia do mascote" width={72} height={72} className="h-16 w-16 object-contain" /><BrandImage src="/farlandgamesname.png" color={chosen} alt="Prévia FarlandGames" className="h-12 max-w-56 object-contain" /></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2"><Label htmlFor="brand-mascot">Escolher mascote (até 1 MB)</Label><Input id="brand-mascot" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={event => setFile(event.target.files?.[0] ?? null)} /></div>
      <div className="space-y-2"><Label htmlFor="brand-color">Cor pessoal</Label><Input id="brand-color" type="color" value={chosen || '#8b5cf6'} disabled={busy} onChange={event => setColor(event.target.value)} /></div>
    </div>
    <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void save()}>Salvar neste dispositivo</Button><Button variant="outline" disabled={busy} onClick={() => { setColor(null); setFile(null); chooseTheme('original'); }}>Restaurar roxo original</Button></div>
  </section>;
}
