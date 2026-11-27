import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Clock, Gamepad2, Home, Menu, Moon, Search, Shield, Sun, LogOut, User, Swords, Compass, Puzzle, Car, Trophy, Crosshair, Smile, Users } from "lucide-react";
import { toast } from "sonner";
import { Copy, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefs, LANGS, type Lang } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { CATEGORIES, catKey } from "@/lib/games";
import { supabase } from "@/integrations/supabase/client";
import { CONTACT_EMAIL } from '@/lib/submissions';
import { CommunityHeader } from '@/components/CommunityHeader';
import { BackgroundPicker } from '@/components/BackgroundPicker';

const ICONS: Record<string, typeof Home> = { action: Swords, adventure: Compass, puzzle: Puzzle, racing: Car, sports: Trophy, shooting: Crosshair, casual: Smile, multiplayer: Users };
const CONTACT = CONTACT_EMAIL;

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang, theme, toggleTheme } = usePrefs();
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(window.matchMedia('(min-width: 768px)').matches); }, []);
  const navigate = useNavigate();
  const loc = useRouterState({ select: (s) => s.location });
  const q = (loc.search as { q?: string }).q ?? "";

  const item = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground";
  const active = { className: "bg-accent text-accent-foreground" };

  return (
    <div className="site-shell min-h-screen">
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center gap-1 border-b bg-background/90 px-2 backdrop-blur sm:gap-3 sm:px-3">
        <Button variant="ghost" size="icon" className="shrink-0" onClick={() => setOpen((o) => !o)} aria-label="Menu"><Menu /></Button>
        <Link to="/home" search={{}} className="flex items-center gap-2 font-display text-xl font-extrabold">
          <Gamepad2 className="h-7 w-7 text-primary" /><span className="hidden sm:inline text-brand-gradient">FarlandGames</span>
        </Link>
        <CommunityHeader />
        <div className="relative mx-auto min-w-0 flex-1 max-w-xl">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => navigate({ to: "/home", search: { q: e.target.value || undefined }, replace: true })}
            placeholder={t("search")}
            className="h-10 w-full rounded-full border bg-card pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <BackgroundPicker />
        <Button variant="ghost" size="icon" className="shrink-0" onClick={toggleTheme} aria-label="Theme">{theme === "dark" ? <Sun /> : <Moon />}</Button>
        <select aria-label={t("language")} title={t("language")} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="h-9 shrink-0 rounded-full border bg-card px-2 text-xs font-bold">
          {(Object.keys(LANGS) as Lang[]).map((l) => <option key={l} value={l}>{l.toUpperCase()} · {LANGS[l]}</option>)}
        </select>
        {isAdmin && <Button asChild variant="outline" size="sm" className="hidden md:inline-flex"><Link to="/admin"><Shield />{t("admin")}</Link></Button>}
        {user ? (
          <Button variant="ghost" size="sm" onClick={() => supabase.auth.signOut()} title={user.email ?? ""}><User /><span className="hidden lg:inline">{t("logout")}</span><LogOut className="lg:hidden" /></Button>
        ) : (
          <Button asChild size="sm"><Link to="/auth">{t("login")}</Link></Button>
        )}
      </header>

      <aside className={`fixed bottom-0 left-0 top-16 z-30 overflow-y-auto border-r bg-background p-3 transition-all ${open ? "w-56" : "w-16"}`}>
        <nav className="space-y-1">
          <Link to="/home" search={{}} className={item} activeProps={active} activeOptions={{ exact: true, includeSearch: true }}><Home className="h-5 w-5 shrink-0" />{open && t("home")}</Link>
          <Link to="/recent" className={item} activeProps={active}><Clock className="h-5 w-5 shrink-0" />{open && t("recent")}</Link>
          <Link to="/embed-html" className={item} activeProps={active}><Code2 className="h-5 w-5 shrink-0" />{open && t("embedNav")}</Link>
          <Link to="/developers" className={item} activeProps={active}><Code2 className="h-5 w-5 shrink-0" />{open && t('developerPortal')}</Link>
          {isAdmin && <Link to="/admin" className={item} activeProps={active}><Shield className="h-5 w-5 shrink-0" />{open && t("admin")}</Link>}
          {open && <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("categories")}</p>}
          {CATEGORIES.map((c) => {
            const Icon = ICONS[c] ?? Home;
            return <Link key={c} to="/home" search={{ category: c }} className={item} activeProps={active} activeOptions={{ includeSearch: true }}><Icon className="h-5 w-5 shrink-0" />{open && t(catKey(c))}</Link>;
          })}
        </nav>
      </aside>

      <div className={`min-w-0 pt-16 transition-all ${open ? "md:pl-56 pl-16" : "pl-16"}`}>
        <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl p-3 sm:p-6">{children}</main>
        <footer className="border-t bg-card px-6 py-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="font-display text-lg font-bold text-brand-gradient">FarlandGames</p>
              <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} FarlandGames</p>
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
    </div>
  );
}
