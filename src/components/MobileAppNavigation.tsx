import { useState } from 'react';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { Code2, Coins, Compass, Crosshair, Heart, Home, LayoutGrid, LogOut, Moon, Puzzle, Search, Settings, Shield, Smile, Sun, Swords, Trophy, UserRound, Users, Car, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { CardFormatToggle } from '@/components/CardFormatToggle';
import { CommunityHeader } from '@/components/CommunityHeader';
import { BackgroundPicker } from '@/components/BackgroundPicker';
import { CATEGORIES, catKey } from '@/lib/games';
import { LANGS, usePrefs, type Lang } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

const ICONS: Record<string, typeof Home> = { action: Swords, adventure: Compass, puzzle: Puzzle, racing: Car, sports: Trophy, shooting: Crosshair, casual: Smile, multiplayer: Users };

export function MobileAppNavigation() {
  const { t, lang, setLang, theme, toggleTheme } = usePrefs();
  const { user, profile, isAdmin, isMod, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useRouterState({ select: (state) => state.location });
  const q = (location.search as { q?: string }).q ?? '';
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const goHome = () => {
    void navigate({ to: '/home', search: {} });
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const openSearch = () => {
    void navigate({ to: '/home', search: q ? { q } : {} });
    setSearchOpen(true);
  };
  const closeAndSignOut = async () => {
    setAccountOpen(false);
    await signOut();
    await navigate({ to: '/auth' });
  };

  const navItem = 'flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <>
      <nav className="app-bottom-nav fixed inset-x-0 bottom-0 z-50 grid-cols-5 border-t bg-background/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur" aria-label="Navegação principal da aplicação">
        <button type="button" className={navItem} onClick={goHome}><Home className="h-5 w-5" /><span className="truncate">{t('home')}</span></button>
        <button type="button" className={navItem} onClick={openSearch}><Search className="h-5 w-5" /><span className="truncate">Procurar</span></button>
        <button type="button" className={navItem} onClick={() => setCategoriesOpen(true)}><LayoutGrid className="h-5 w-5" /><span className="truncate">{t('categories')}</span></button>
        <Link to="/home" search={{ section: 'favorites' }} className={navItem}><Heart className="h-5 w-5" /><span className="max-w-full truncate">Favoritos</span></Link>
        <button type="button" className={navItem} onClick={() => setAccountOpen(true)}><UserRound className="h-5 w-5" /><span className="truncate">Conta</span></button>
      </nav>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="top-20 w-[calc(100%-1.5rem)] translate-y-0 rounded-2xl sm:max-w-xl">
          <DialogTitle>Procurar jogos</DialogTitle>
          <DialogDescription>Encontre um jogo e escolha o formato dos cartões.</DialogDescription>
          <div className="flex min-w-0 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                autoFocus
                aria-label={t('search')}
                value={q}
                onChange={(event) => void navigate({ to: '/home', search: { q: event.target.value || undefined }, replace: true })}
                placeholder={t('search')}
                className="h-11 w-full rounded-full border bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <CardFormatToggle />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={categoriesOpen} onOpenChange={setCategoriesOpen}>
        <DialogContent className="max-h-[80dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl sm:max-w-md">
          <DialogTitle>{t('categories')}</DialogTitle>
          <DialogDescription>Escolha uma categoria para filtrar o catálogo.</DialogDescription>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((category) => {
              const Icon = ICONS[category] ?? LayoutGrid;
              return <Link key={category} to="/home" search={{ category }} onClick={() => setCategoriesOpen(false)} className="flex items-center gap-2 rounded-xl border bg-card p-3 text-sm font-medium"><Icon className="h-5 w-5 shrink-0 text-primary" /><span>{t(catKey(category))}</span></Link>;
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl sm:max-w-md">
          <DialogTitle>{user ? (profile?.username ?? t('myProfile')) : t('login')}</DialogTitle>
          <DialogDescription>Conta, conversas e preferências do FarlandGames.</DialogDescription>
          <div className="grid gap-2">
            {user && profile && <Button asChild variant="outline" className="justify-start"><Link to="/profile/$username" params={{ username: profile.username }} onClick={() => setAccountOpen(false)}><UserRound />{t('myProfile')}</Link></Button>}
            {user && <Button asChild variant="outline" className="justify-start"><Link to="/settings" onClick={() => setAccountOpen(false)}><Settings />{t('accountSettings')}</Link></Button>}
            <Button asChild variant="outline" className="justify-start"><Link to="/memberships" onClick={() => setAccountOpen(false)}><Coins />VIP e Premium</Link></Button>
            <Button asChild variant="outline" className="justify-start"><Link to="/farpass" onClick={() => setAccountOpen(false)}><Trophy />Farpass</Link></Button>
            <Button asChild variant="outline" className="justify-start"><Link to="/referrals" onClick={() => setAccountOpen(false)}><Users />Convidar amigos</Link></Button>
            <Button asChild variant="outline" className="justify-start"><Link to="/rankings" onClick={() => setAccountOpen(false)}><Trophy />Rankings</Link></Button>
            <Button asChild variant="outline" className="justify-start"><Link to="/roulette" onClick={() => setAccountOpen(false)}><Coins />Roleta diária</Link></Button>
            <Button asChild variant="outline" className="justify-start"><Link to="/recent" onClick={() => setAccountOpen(false)}><Clock />{t('recent')}</Link></Button>
            <Button asChild variant="outline" className="justify-start"><Link to="/buy-farcoins" onClick={() => setAccountOpen(false)}><Coins />{t('buyFarcoins')}</Link></Button>
            <Button asChild variant="outline" className="justify-start"><Link to="/developers" onClick={() => setAccountOpen(false)}><Code2 />{t('developerPortal')}</Link></Button>
            {isMod && <Button asChild variant="outline" className="justify-start"><Link to="/admin" search={{ tab: isAdmin ? 'catalog' : 'users' }} onClick={() => setAccountOpen(false)}><Shield />{t('admin')}</Link></Button>}
          </div>
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Comunidade</p>
            <CommunityHeader />
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <BackgroundPicker showWallpaper={false} />
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Tema claro ou escuro">{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
            <select aria-label={t('language')} value={lang} onChange={(event) => setLang(event.target.value as Lang)} className="h-9 rounded-full border bg-card px-2 text-xs font-bold">
              {(Object.keys(LANGS) as Lang[]).map((language) => <option key={language} value={language}>{language.toUpperCase()} · {LANGS[language]}</option>)}
            </select>
          </div>
          {user ? <Button variant="outline" onClick={() => void closeAndSignOut()}><LogOut />{t('logout')}</Button> : <Button asChild><Link to="/auth" onClick={() => setAccountOpen(false)}><UserRound />{t('login')}</Link></Button>}
        </DialogContent>
      </Dialog>
    </>
  );
}
