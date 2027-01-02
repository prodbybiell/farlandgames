import { useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { SITE_THEMES, useSiteTheme } from '@/lib/site-theme';
import { Button } from './ui/button';
import { PersonalFontPicker } from './PersonalFontPicker';

export function SiteThemePicker() {
  const { themeId, chooseTheme } = useSiteTheme();
  const [open, setOpen] = useState(false);
  return <section className="space-y-3 border-t pt-4">
    <Button type="button" variant="outline" className="w-full" onClick={() => setOpen(value => !value)} aria-expanded={open}><Palette />Importar / Escolher disponível</Button>
    <p className="text-xs text-muted-foreground">Cores, ícones e fontes mudam apenas neste dispositivo.</p>
    <Button type="button" variant="outline" className="w-full" onClick={() => chooseTheme('original')}>Restaurar roxo original</Button>
    {open && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {SITE_THEMES.map(theme => <Button key={theme.id} type="button" variant={themeId === theme.id ? 'default' : 'outline'} className="h-auto min-w-0 flex-col gap-2 whitespace-normal py-3" onClick={() => chooseTheme(theme.id)} aria-pressed={themeId === theme.id}>
        {theme.iconUrl ? <img src={theme.iconUrl} alt="" width={48} height={48} loading="lazy" fetchPriority="low" className="h-12 w-12 object-contain" /> : <span className="h-12 w-12 rounded-full border-4 border-primary" style={{ backgroundColor: theme.swatch }} />}
        <span className="flex items-center gap-1 text-xs">{themeId === theme.id && <Check className="h-3 w-3" />}{theme.label}</span>
      </Button>)}
    </div>}
    <PersonalFontPicker />
  </section>;
}
