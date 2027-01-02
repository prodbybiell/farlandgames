import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { validBrandColor } from './site-branding';
import orangeIcon from '@/assets/themes/orange-icon.asset.json';
import greenIcon from '@/assets/themes/green-icon.asset.json';
import pinkIcon from '@/assets/themes/pink-icon.asset.json';
import whiteIcon from '@/assets/themes/white-icon.asset.json';
import orangeName from '@/assets/themes/orange-name.asset.json';
import greenName from '@/assets/themes/green-name.asset.json';
import pinkName from '@/assets/themes/pink-name.asset.json';
import whiteName from '@/assets/themes/white-name.asset.json';

export type SiteThemeId = 'original' | 'orange' | 'green' | 'pink' | 'white';
export type SiteTheme = { id: SiteThemeId; label: string; hue: number; iconUrl: string | null; nameUrl: string | null; swatch: string };
export const SITE_THEMES: readonly SiteTheme[] = [
  { id: 'original', label: 'Original', hue: 285, iconUrl: null, nameUrl: null, swatch: '#8b5cf6' },
  { id: 'orange', label: 'Laranja', hue: 45, iconUrl: orangeIcon.url, nameUrl: orangeName.url, swatch: '#f59e0b' },
  { id: 'green', label: 'Verde', hue: 145, iconUrl: greenIcon.url, nameUrl: greenName.url, swatch: '#22c55e' },
  { id: 'pink', label: 'Rosa', hue: 330, iconUrl: pinkIcon.url, nameUrl: pinkName.url, swatch: '#ec4899' },
  { id: 'white', label: 'Branco', hue: 285, iconUrl: whiteIcon.url, nameUrl: whiteName.url, swatch: '#e5e7eb' },
];
export function isSiteThemeId(value: string | null): value is SiteThemeId { return SITE_THEMES.some(theme => theme.id === value); }
export function siteThemeFor(id: SiteThemeId) { return SITE_THEMES.find(theme => theme.id === id) ?? SITE_THEMES[0]!; }
type PersonalBrand = { color: string; mascot: string };
type SiteThemeContext = { theme: SiteTheme; themeId: SiteThemeId; personalBrand: PersonalBrand; chooseTheme: (id: SiteThemeId) => void; saveBrand: (brand: PersonalBrand) => void };
const Context = createContext<SiteThemeContext>({ theme: SITE_THEMES[0]!, themeId: 'original', personalBrand: { color: '', mascot: '' }, chooseTheme: () => {}, saveBrand: () => {} });
function persist(key: string, value: string) {
  try { localStorage.setItem(key, value); return true; }
  catch { toast.error('Não foi possível salvar alterações neste dispositivo. A aparência mudou apenas nesta sessão.'); return false; }
}
export function SiteThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<SiteThemeId>('original');
  const [personalBrand, setPersonalBrand] = useState<PersonalBrand>({ color: '', mascot: '' });
  useEffect(() => {
    try {
      const saved = localStorage.getItem('fg-site-theme');
      if (isSiteThemeId(saved)) setThemeId(saved);
      const brand = JSON.parse(localStorage.getItem('fg-personal-brand') ?? 'null');
      if (brand) setPersonalBrand({ color: validBrandColor(typeof brand.color === 'string' ? brand.color : ''), mascot: typeof brand.mascot === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(brand.mascot) ? brand.mascot : '' });
    } catch { /* The original purple remains available even with blocked storage. */ }
  }, []);
  const theme = siteThemeFor(themeId);
  useEffect(() => {
    const root = document.documentElement;
    if (themeId === 'original') delete root.dataset['siteTheme']; else root.dataset['siteTheme'] = themeId;
    root.style.setProperty('--hue', String(theme.hue));
    for (const name of ['--primary', '--ring']) {
      if (personalBrand.color) root.style.setProperty(name, personalBrand.color); else root.style.removeProperty(name);
    }
    const favicon = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (favicon) favicon.href = personalBrand.mascot || theme.iconUrl || '/favicon.png';
  }, [themeId, theme.hue, theme.iconUrl, personalBrand]);
  const value = useMemo<SiteThemeContext>(() => ({
    theme, themeId, personalBrand,
    chooseTheme: id => {
      setThemeId(id);
      setPersonalBrand({ color: '', mascot: '' });
      const savedTheme = persist('fg-site-theme', id);
      const savedBrand = persist('fg-personal-brand', JSON.stringify({ color: '', mascot: '' }));
      if (savedTheme && savedBrand) toast.success(id === 'original' ? 'Roxo original restaurado neste dispositivo.' : 'Cor salva apenas neste dispositivo.');
    },
    saveBrand: brand => {
      const safe = { color: validBrandColor(brand.color), mascot: brand.mascot };
      setPersonalBrand(safe);
      if (persist('fg-personal-brand', JSON.stringify(safe))) toast.success('Aparência salva apenas neste dispositivo.');
    },
  }), [theme, themeId, personalBrand]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useSiteTheme = () => useContext(Context);
