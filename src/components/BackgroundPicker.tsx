import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { backgroundOptions, resolveBackground } from '@/lib/backgrounds';
import { usePrefs, HUES } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export function BackgroundPicker() {
  const { t, hue, setHue } = usePrefs();
  const { isAdmin } = useAuth();
  const [selected, setSelected] = useState('');
  const backgrounds = useQuery(backgroundOptions(false, isAdmin));
  useEffect(() => { setSelected(localStorage.getItem('fg-background') ?? ''); }, []);
  const active = resolveBackground(backgrounds.data ?? [], selected);
  const choose = (id: string) => { setSelected(id); localStorage.setItem('fg-background', id); };
  return <>
    {active && createPortal(<div className="site-wallpaper" aria-hidden="true"><img src={active.url} alt="" onError={() => choose('')} /></div>, document.body)}
    <Dialog>
      <DialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" aria-label={t('siteThemes')} title={t('siteThemes')}><Palette className="h-4 w-4 sm:h-5 sm:w-5" /></Button></DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t('siteThemes')}</DialogTitle></DialogHeader>
        <p className="text-sm font-semibold">{t('themeColor')}</p>
        <div className="flex flex-wrap gap-2">{HUES.map(h => <button key={h} type="button" onClick={() => setHue(h)} aria-label={`${t('themeColor')} ${h}`} aria-pressed={hue === h} className={`grid h-9 w-9 place-items-center rounded-full border-2 ${hue === h ? 'border-foreground' : 'border-transparent'}`} style={{ background: `oklch(0.6 0.21 ${h})` }}>{hue === h && <Check className="h-4 w-4 text-primary-foreground" />}</button>)}</div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant={!active ? 'default' : 'outline'} className="h-28 whitespace-normal" onClick={() => choose('')}>{!active && <Check />}{t('defaultBackground')}</Button>
          {backgrounds.data?.map(bg => <Button key={bg.id} variant={active?.id === bg.id ? 'default' : 'outline'} className="h-auto min-w-0 flex-col overflow-hidden p-0" onClick={() => choose(bg.id)} aria-pressed={active?.id === bg.id}>
            <img src={bg.url} alt="" className="aspect-video w-full object-cover" />
            <span className="flex w-full items-center justify-center gap-2 whitespace-normal break-words p-2">{active?.id === bg.id && <Check className="shrink-0" />}{bg.name}{bg.admin_only && ' · Admin'}</span>
          </Button>)}
        </div>
        {backgrounds.isPending && <p className="text-sm text-muted-foreground">{t('loading')}</p>}
        {backgrounds.isError && <Button variant="outline" onClick={() => backgrounds.refetch()}>{t('retry')}</Button>}
        {backgrounds.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('noBackgrounds')}</p>}
      </DialogContent>
    </Dialog>
  </>;
}