import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import orangeIcon from '@/assets/themes/orange-icon.asset.json';
import greenIcon from '@/assets/themes/green-icon.asset.json';
import pinkIcon from '@/assets/themes/pink-icon.asset.json';
import whiteIcon from '@/assets/themes/white-icon.asset.json';
import orangeName from '@/assets/themes/orange-name.asset.json';
import greenName from '@/assets/themes/green-name.asset.json';
import pinkName from '@/assets/themes/pink-name.asset.json';
import whiteName from '@/assets/themes/white-name.asset.json';

export type SiteThemeId = 'original' | 'orange' | 'green' | 'pink' | 'white';
export type SiteTheme = {
  id: SiteThemeId;
  label: string;
  hue: number;
  iconUrl: string | null;
  nameUrl: string | null;
  swatch: string;
};

export const SITE_THEMES: readonly SiteTheme[] = [
  { id: 'original', label: 'Original', hue: 285, iconUrl: null, nameUrl: null, swatch: '#8b5cf6' },
  { id: 'orange', label: 'Laranja', hue: 45, iconUrl: orangeIcon.url, nameUrl: orangeName.url, swatch: '#f59e0b' },
  { id: 'green', label: 'Verde', hue: 145, iconUrl: greenIcon.url, nameUrl: greenName.url, swatch: '#22c55e' },
  { id: 'pink', label: 'Rosa', hue: 330, iconUrl: pinkIcon.url, nameUrl: pinkName.url, swatch: '#ec4899' },
  { id: 'white', label: 'Branco', hue: 285, iconUrl: whiteIcon.url, nameUrl: whiteName.url, swatch: '#e5e7eb' },
];
const STORAGE_KEY = 'fg-site-theme';
export function isSiteThemeId(value: string | null): value is SiteThemeId {
  return SITE_THEMES.some(theme => theme.id === value);
}
export function siteThemeFor(id: SiteThemeId) {
  return SITE_THEMES.find(theme => theme.id === id) ?? SITE_THEMES[0]!;
}

type SiteThemeContext = { theme: SiteTheme; themeId: SiteThemeId; chooseTheme: (id: SiteThemeId) => void };
const Context = createContext<SiteThemeContext>({ theme: SITE_THEMES[0]!, themeId: 'original', chooseTheme: () => {} });

export function SiteThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<SiteThemeId>('original');
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isSiteThemeId(saved)) setThemeId(saved);
  }, []);
  const theme = siteThemeFor(themeId);
  useEffect(() => {
    const root = document.documentElement;
    if (themeId === 'original') delete root.dataset['siteTheme'];
    else root.dataset['siteTheme'] = themeId;
    root.style.setProperty('--hue', String(theme.hue));
    const favicon = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (favicon) favicon.href = theme.iconUrl ?? '/favicon.png';
  }, [themeId, theme.hue, theme.iconUrl]);
  const value = useMemo<SiteThemeContext>(() => ({
    theme,
    themeId,
    chooseTheme: id => {
      setThemeId(id);
      try { localStorage.setItem(STORAGE_KEY, id); } catch { /* keep the visual choice for this session */ }
    },
  }), [theme, themeId]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useSiteTheme = () => useContext(Context);
