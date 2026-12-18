import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { backgroundOptions, resolveBackground } from '@/lib/backgrounds';
import { usePrefs, HUES } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/integrations/supabase/client';
import { hasMinRole } from '@/lib/roles';
import { BackgroundImage } from './BackgroundImage';

export function BackgroundPicker({ showWallpaper = true }: { showWallpaper?: boolean }) {
  const { t, hue, setHue } = usePrefs();
  const { isAdmin, user, role, activeBan } = useAuth();
  const [selected, setSelected] = useState('');
  const backgrounds = useQuery(backgroundOptions(false, isAdmin, user?.id ?? ''));
  const inventory = useQuery({ queryKey: ['banner-inventory', user?.id], enabled: !!user && !activeBan, queryFn: async () => {
    const synced = await supabase.rpc('sync_creator_banners');
    if (synced.error) throw synced.error;
    const { data, error } = await supabase.from('user_banners').select('banner_id,quantity');
    if (error) throw error;
    return data ?? [];
  }});
  const visible = (backgrounds.data ?? []).filter(bg => !bg.creator_only || isAdmin || (hasMinRole(role, 'content_creator') && inventory.data?.some(item => item.banner_id === bg.id)));
  useEffect(() => { setSelected(localStorage.getItem('fg-background') ?? ''); }, []);
  const active = resolveBackground(visible, selected);
  const choose = (id: string) => { setSelected(id); localStorage.setItem('fg-background', id); };
  return <>
    {showWallpaper && active && createPortal(<div className="site-wallpaper" aria-hidden="true"><BackgroundImage path={active.image_path} alt="" onError={() => choose('')} /></div>, document.body)}
    <Dialog>
      <DialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" aria-label={t('siteThemes')} title={t('siteThemes')}><Palette className="h-4 w-4 sm:h-5 sm:w-5" /></Button></DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{t('siteThemes')}</DialogTitle></DialogHeader>
        <p className="text-sm font-semibold">{t('themeColor')}</p>
        <div className="flex flex-wrap gap-2">{HUES.map(h => <button key={h} type="button" onClick={() => setHue(h)} aria-label={`${t('themeColor')} ${h}`} aria-pressed={hue === h} className={`grid h-9 w-9 place-items-center rounded-full border-2 ${hue === h ? 'border-foreground' : 'border-transparent'}`} style={{ background: `oklch(0.6 0.21 ${h})` }}>{hue === h && <Check className="h-4 w-4 text-primary-foreground" />}</button>)}</div>
        <div className="grid grid-cols-2 gap-3">
          <Button variant={!active ? 'default' : 'outline'} className="h-28 whitespace-normal" onClick={() => choose('')}>{!active && <Check />}{t('defaultBackground')}</Button>
          {visible.map(bg => <Button key={bg.id} variant={active?.id === bg.id ? 'default' : 'outline'} className="h-auto min-w-0 flex-col overflow-hidden p-0" onClick={() => choose(bg.id)} aria-pressed={active?.id === bg.id}>
            <BackgroundImage path={bg.image_path} alt="" loading="lazy" className="aspect-video w-full object-cover" />
            <span className="flex w-full items-center justify-center gap-2 whitespace-normal break-words p-2">{active?.id === bg.id && <Check className="shrink-0" />}{bg.name}{bg.admin_only && ' · Admin'}{bg.creator_only && ` · Exclusivo · ${inventory.data?.find(item => item.banner_id === bg.id)?.quantity ?? 0} cópias`}</span>
          </Button>)}
        </div>
        {backgrounds.isPending && <p className="text-sm text-muted-foreground">{t('loading')}</p>}
        {backgrounds.isError && <Button variant="outline" onClick={() => backgrounds.refetch()}>{t('retry')}</Button>}
        {backgrounds.data?.length === 0 && <p className="text-sm text-muted-foreground">{t('noBackgrounds')}</p>}
      </DialogContent>
    </Dialog>
  </>;
}