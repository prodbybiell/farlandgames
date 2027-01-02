import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Star as StarIcon, Ban, Clock, Coins, History, Home, Menu, MessageSquareWarning, Moon, Search, Settings, Shield, Sun, LogOut, User, UserCog, Swords, Compass, Puzzle, Car, Trophy, Crosshair, Smile, Users } from "lucide-react";
import { toast } from "sonner";
import { Copy, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefs, LANGS, type Lang } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { CATEGORIES, catKey } from "@/lib/games";
import { CONTACT_EMAIL } from '@/lib/submissions';
import { CommunityHeader } from '@/components/CommunityHeader';
import { BackgroundPicker } from '@/components/BackgroundPicker';
import { BannedScreen } from '@/components/BannedScreen';
import { UserAvatar } from '@/components/RoleBadge';
import { FestivalAnnouncements } from '@/components/FestivalAnnouncements';
import { InstallAppButton } from '@/components/InstallAppButton';
import { SplashScreen } from '@/components/SplashScreen';
import { MobileAppNavigation } from '@/components/MobileAppNavigation';
import { CardFormatToggle } from '@/components/CardFormatToggle';

import { OptionalAuthEntry } from '@/components/OptionalAuthEntry';
import { BrandImage } from '@/components/BrandImage';
import { GlobalNotice } from '@/components/GlobalNotice';
import { useSiteTheme } from '@/lib/site-theme';

const ICONS: Record<string, typeof Home> = { action: Swords, adventure: Compass, puzzle: Puzzle, racing: Car, sports: Trophy, shooting: Crosshair, casual: Smile, multiplayer: Users };
const CONTACT = CONTACT_EMAIL;

export function AppShell({ children }: { children: ReactNode }) {
  const { theme: siteTheme, personalBrand } = useSiteTheme();
  const { t, lang, setLang, theme, toggleTheme } = usePrefs();
  const { user, profile, isMod, isAdmin, activeBan, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(window.matchMedia('(min-width: 768px)').matches); }, []);
  const navigate = useNavigate();
  const loc = useRouterState({ select: (s) => s.location });
  const q = (loc.search as { q?: string }).q ?? "";

  if (activeBan) return <BannedScreen />;

  const item = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground";
  const active = { className: "bg-accent text-accent-foreground" };

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <div className="site-shell min-h-screen">
      <SplashScreen />
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center gap-0.5 border-b bg-background/90 px-1.5 backdrop-blur sm:gap-2 sm:px-3">
        <Button variant="ghost" size="icon" className="app-header-secondary h-8 w-8 shrink-0 sm:h-9 sm:w-9" onClick={() => setOpen((o) => !o)} aria-label="Menu"><Menu className="h-4 w-4 sm:h-5 sm:w-5" /></Button>
        <Link to="/home" search={{}} className="flex shrink-0 items-center gap-0 font-display text-xl font-extrabold">
          <BrandImage
            color={personalBrand.color}
            src={personalBrand.mascot || siteTheme.iconUrl || "/mascote.png"}
            alt="Mascote FarlandGames"
            className="h-9 w-9 rounded-md object-contain sm:h-11 sm:w-11"
          />
          <BrandImage
            color={personalBrand.color}
            src={siteTheme.nameUrl ?? "/farlandgamesname.png"}
            alt="FarlandGames"
            className="-ml-1 h-10 w-auto max-w-44 object-contain sm:-ml-2 sm:h-12 sm:max-w-none"
          />
        </Link>
        <div className="app-header-secondary contents"><CommunityHeader /></div>
        <div className="app-top-search relative mx-auto hidden min-w-0 flex-1 max-w-xl items-center gap-2 sm:flex">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => navigate({ to: "/home", search: { q: e.target.value || undefined }, replace: true })}
              placeholder={t("search")}
              className="h-10 w-full rounded-full border bg-card pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <CardFormatToggle />
        </div>
        <div className="app-header-secondary flex-1 max-sm:block" />
        <InstallAppButton />
        <div className="app-header-secondary contents"><BackgroundPicker /></div>
        <Button variant="ghost" size="icon" className="app-header-secondary h-8 w-8 shrink-0 sm:h-9 sm:w-9" onClick={toggleTheme} aria-label="Theme">{theme === "dark" ? <Sun className="h-4 w-4 sm:h-5 sm:w-5" /> : <Moon className="h-4 w-4 sm:h-5 sm:w-5" />}</Button>
        <select aria-label={t("language")} title={t("language")} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="app-header-secondary h-8 w-11 shrink-0 rounded-full border bg-card px-1 text-[11px] font-bold sm:h-9 sm:w-auto sm:px-2 sm:text-xs">
          {(Object.keys(LANGS) as Lang[]).map((l) => <option key={l} value={l}>{l.toUpperCase()} · {LANGS[l]}</option>)}
        </select>
        {isMod && <Button asChild variant="outline" size="sm" className="app-header-secondary hidden md:inline-flex"><Link to="/admin" search={{ tab: isAdmin ? "catalog" : "users" }}><Shield />{t("admin")}</Link></Button>}
        {user ? (
          <div className="app-header-secondary flex shrink-0 items-center gap-0.5 sm:gap-1">
            {profile && (
              <Link to="/profile/$username" params={{ username: profile.username }} className="hidden items-center gap-2 rounded-full px-2 py-1 text-sm font-medium hover:bg-accent sm:flex" title={t("myProfile")}>
                <UserAvatar username={profile.username} avatarUrl={profile.avatar_url} size="sm" />
                <span className="max-w-[110px] truncate">{profile.username}</span>
              </Link>
            )}
            <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3" onClick={handleSignOut} title={t("logout")} aria-label={t("logout")}><LogOut className="h-4 w-4" /><span className="hidden lg:inline">{t("logout")}</span></Button>
          </div>
        ) : (
          <Button asChild size="sm" className="app-header-secondary h-8 px-2 text-xs sm:h-9 sm:px-3 sm:text-sm"><Link to="/auth">{t("login")}</Link></Button>
        )}
      </header>

      <aside className={`app-sidebar fixed bottom-0 left-0 top-16 z-30 overflow-y-auto border-r bg-background p-3 transition-all ${open ? "w-56" : "w-16"}`}>
        <nav className="space-y-1">
          <Link to="/home" search={{}} className={item} activeProps={active} activeOptions={{ exact: true, includeSearch: true }}><Home className="h-5 w-5 shrink-0" />{open && t("home")}</Link>
          <Link to="/memberships" className={item} activeProps={active}><StarIcon className="h-5 w-5 shrink-0" />{open && "VIP e Premium"}</Link>
          <Link to="/farpass" className={item} activeProps={active}><Trophy className="h-5 w-5 shrink-0" />{open && "Farpass"}</Link>
          <Link to="/referrals" className={item} activeProps={active}><Users className="h-5 w-5 shrink-0" />{open && "Convidar amigos"}</Link>
          <Link to="/rankings" className={item} activeProps={active}><Trophy className="h-5 w-5 shrink-0" />{open && "Rankings"}</Link>
          <Link to="/roulette" className={item} activeProps={active}><Coins className="h-5 w-5 shrink-0" />{open && "Roleta diária"}</Link>
          <Link to="/recent" className={item} activeProps={active}><Clock className="h-5 w-5 shrink-0" />{open && t("recent")}</Link>
          <Link to="/embed-html" className={item} activeProps={active}><Code2 className="h-5 w-5 shrink-0" />{open && t("embedNav")}</Link>
          <Link to="/buy-farcoins" className={item} activeProps={active}><Coins className="h-5 w-5 shrink-0 text-primary" />{open && t("buyFarcoins")}</Link>
          <Link to="/developers" className={item} activeProps={active}><Code2 className="h-5 w-5 shrink-0" />{open && t('developerPortal')}</Link>
          {user && (
            <>
              {open && <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("myProfile")}</p>}
              {profile && <Link to="/profile/$username" params={{ username: profile.username }} className={item} activeProps={active}><User className="h-5 w-5 shrink-0" />{open && t("myProfile")}</Link>}
              <Link to="/settings" className={item} activeProps={active}><Settings className="h-5 w-5 shrink-0" />{open && t("accountSettings")}</Link>
            </>
          )}
          {isMod && (
            <>
              {open && <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("admin")}</p>}
              {isAdmin && <Link to="/admin" search={{ tab: "catalog" }} className={item} activeProps={active} activeOptions={{ includeSearch: true }}><Shield className="h-5 w-5 shrink-0" />{open && t("admin")}</Link>}
              <Link to="/admin" search={{ tab: "users" }} className={item} activeProps={active} activeOptions={{ includeSearch: true }}><UserCog className="h-5 w-5 shrink-0" />{open && t("userManagement")}</Link>
              <Link to="/admin" search={{ tab: "chat" }} className={item} activeProps={active} activeOptions={{ includeSearch: true }}><MessageSquareWarning className="h-5 w-5 shrink-0" />{open && t("chatModeration")}</Link>
              <Link to="/admin" search={{ tab: "bans" }} className={item} activeProps={active} activeOptions={{ includeSearch: true }}><Ban className="h-5 w-5 shrink-0" />{open && t("activeBans")}</Link>
              <Link to="/admin" search={{ tab: "logs" }} className={item} activeProps={active} activeOptions={{ includeSearch: true }}><History className="h-5 w-5 shrink-0" />{open && t("moderationHistory")}</Link>
            </>
          )}
          {open && <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("categories")}</p>}
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c] ?? Home;
            return <Link key={c} to="/home" search={{ category: c }} className={item} activeProps={active} activeOptions={{ includeSearch: true }}><Icon className="h-5 w-5 shrink-0" />{open && t(catKey(c))}</Link>;
          })}
        </nav>
      </aside>

      <div className={`app-content min-w-0 pt-16 transition-all ${open ? "md:pl-56 pl-16" : "pl-16"}`}>
        <GlobalNotice /><main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl p-3 sm:p-6"><OptionalAuthEntry /><FestivalAnnouncements />{children}</main>
        <footer className="border-t bg-card px-6 py-8">
          <div className="mx-auto mb-5 flex max-w-7xl flex-wrap gap-4 text-sm"><Link to="/privacy" className="text-primary underline">Política de privacidade</Link><Link to="/terms" className="text-primary underline">Termos de uso</Link></div>
          <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div>
              <BrandImage
                color={personalBrand.color}
                src={siteTheme.nameUrl ?? "/farlandgamesname.png"}
                alt="FarlandGames"
                className="h-11 w-auto object-contain"
              />
            </div>
            <div className="max-w-md">
              <h3 className="font-semibold">{t("submitTitle")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t("submitText")}</p>
              <a href={`mailto:${CONTACT}`} className="mt-2 inline-block font-medium text-cyan hover:underline">{CONTACT}</a>
              <Button variant="outline" size="sm" className="ml-3" onClick={() => navigator.clipboard.writeText(CONTACT).then(() => toast.success(t("copied")))}><Copy />{t("copy")}</Button>
            </div>
          </div>
        </footer>
      </div>
      <MobileAppNavigation />
    </div>
  );
}
