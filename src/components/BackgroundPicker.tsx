import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { backgroundOptions, resolveBackground } from '@/lib/backgrounds';
import { usePrefs } from '@/lib/i18n';

export function BackgroundPicker() {
  const { t } = usePrefs();
  const [selected, setSelected] = useState('');
  const backgrounds = useQuery(backgroundOptions());
  useEffect(() => { setSelected(localStorage.getItem('fg-background') ?? ''); }, []);
  const active = resolveBackground(backgrounds.data ?? [], selected);
  const choose = (id: string) => { setSelected(id); localStorage.setItem('fg-background', id); };
  return <>
    {active && createPortal(<div className="site-wallpaper" aria-hidden="true"><img src={active.url} alt="" onError={() => choose('')} /></div>, document.body)}
    <Dialog>
      <DialogTrigger asChild><Button variant="ghost" size="icon" className="shrink-0" aria-label={t('siteThemes')} title={t('siteThemes')}><Palette /></Button></DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t('siteThemes')}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Button variant={!active ? 'default' : 'outline'} className="h-28 whitespace-normal" onClick={() => choose('')}>{!active && <Check />}{t('defaultBackground')}</Button>
          {backgrounds.data?.map(bg => <Button key={bg.id} variant={active?.id === bg.id ? 'default' : 'outline'} className="h-auto min-w-0 flex-col overflow-hidden p-0" onClick={() => choose(bg.id)} aria-pressed={active?.id === bg.id}>
            <img src={bg.url} alt="" className="aspect-video w-full object-cover" />
            <span className="flex w-full items-center justify-center gap-2 whitespace-normal break-words p-2">{active?.id === bg.id && <Check className="shrink-0" />}{bg.name}</span>
          </Button>)}
        </div>
        {backgrounds.isPending && <p className="text-sm text-muted-foreground">{t('loading')}</p>}
        {backgrounds.isError && <Button variant="outline" onClick={() => backgrounds.refetch()}>{t('retry')}</Button>}
        {backgrounds.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('noBackgrounds')}</p>}
      </DialogContent>
    </Dialog>
  </>;
}