import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { readPersonalFont, savePersonalFont, validateFontFile } from '@/lib/personal-font';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

export function PersonalFontPicker({ restoreOnly = false }: { restoreOnly?: boolean }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef<FontFace | null>(null);
  const version = useRef(0);
  const apply = async (file: File, current: number) => {
    validateFontFile(file);
    const face = await new FontFace('FarlandPersonal', await file.arrayBuffer()).load();
    if (current !== version.current) return;
    document.fonts.forEach(existing => { if (existing.family === 'FarlandPersonal') document.fonts.delete(existing); });
    document.fonts.add(face); active.current = face;
    document.documentElement.style.setProperty('--personal-font', 'FarlandPersonal');
    setName(file.name);
  };
  useEffect(() => {
    const current = ++version.current;
    void readPersonalFont().then(async file => { if (!file) return; if (restoreOnly) await apply(file, current); else if (current === version.current) setName(file.name); }).catch(() => {});
    return () => {
      ++version.current;
      if (restoreOnly) { if (active.current) document.fonts.delete(active.current); document.documentElement.style.removeProperty('--personal-font'); }
    };
  }, [restoreOnly]);
  const upload = async (file: File) => {
    setBusy(true);
    try { await apply(file, ++version.current); await savePersonalFont(file); toast.success('Fonte salva apenas neste dispositivo.'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível salvar a fonte neste dispositivo.'); }
    finally { setBusy(false); }
  };
  if (restoreOnly) return null;
  return <section className="space-y-3 border-t pt-4">
    <Label htmlFor="personal-font">Importar fonte (.ttf, .otf, .woff, .woff2)</Label>
    <Input id="personal-font" type="file" accept=".ttf,.otf,.woff,.woff2" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }} />
    <p className="text-xs text-muted-foreground">Até 2 MB. Não enviamos a fonte para o site nem para outros utilizadores. A extensão correta é .ttf, não .tff.</p>
    {name && <p className="break-words text-sm">Fonte atual: {name}</p>}
    <Button type="button" variant="outline" disabled={busy} onClick={() => { ++version.current; document.fonts.forEach(face => { if (face.family === 'FarlandPersonal') document.fonts.delete(face); }); active.current = null; document.documentElement.style.removeProperty('--personal-font'); setName(''); void savePersonalFont(null).then(() => toast.success('Fonte original restaurada.')).catch(() => toast.error('Não foi possível salvar alterações neste dispositivo.')); }}>Restaurar fonte original</Button>
  </section>;
}
