import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Lock, Search, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { achievementActionLabel, RARITIES } from "@/lib/festival-rules";
import { usePrefs } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const PAGE_SIZE = 24;

export function AchievementsPanel() {
  const { user } = useAuth();
  const { t, lang } = usePrefs();
  const [filter, setFilter] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const achievements = useQuery({
    queryKey: ["my-achievements", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return { all: [], unlocked: [] };
      const { error: refreshError } = await supabase.rpc("refresh_user_achievements");
      if (refreshError) throw refreshError;
      const [all, unlocked] = await Promise.all([
        supabase.from("achievements").select("*").eq("published", true).order("action").order("target_count"),
        supabase.from("user_achievements").select("*").eq("user_id", user.id),
      ]);
      if (all.error) throw all.error;
      if (unlocked.error) throw unlocked.error;
      return { all: all.data ?? [], unlocked: unlocked.data ?? [] };
    },
  });

  const unlockedIds = useMemo(() => new Set((achievements.data?.unlocked ?? []).map((item) => item.achievement_id)), [achievements.data]);
  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(lang);
    return (achievements.data?.all ?? []).filter((achievement) => {
      const isUnlocked = unlockedIds.has(achievement.id);
      if (filter === "unlocked" && !isUnlocked) return false;
      if (filter === "locked" && isUnlocked) return false;
      if (rarity !== "all" && achievement.rarity !== rarity) return false;
      if (term && !`${achievement.title} ${achievement.description}`.toLocaleLowerCase(lang).includes(term)) return false;
      return true;
    });
  }, [achievements.data, filter, rarity, search, unlockedIds, lang]);

  if (!user) return null;
  const all = achievements.data?.all ?? [];
  const unlocked = achievements.data?.unlocked ?? [];
  const shown = visible.slice(0, visibleCount);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Trophy className="h-5 w-5 text-primary" />{t('Achievements')} · {unlocked.length}/{all.length}</h2>
        <span className="text-sm text-muted-foreground">{t('{percent}% completed', { percent: all.length ? Math.round((unlocked.length / all.length) * 100) : 0 })}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={t('Achievement progress')} aria-valuemin={0} aria-valuemax={all.length} aria-valuenow={unlocked.length}>
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${all.length ? Math.min(100, (unlocked.length / all.length) * 100) : 0}%` }} />
      </div>
      <Tabs value={filter} onValueChange={(value) => { setFilter(value); setVisibleCount(PAGE_SIZE); }}>
        <TabsList className="h-auto flex-wrap"><TabsTrigger value="all">{t('All')}</TabsTrigger><TabsTrigger value="unlocked">{t('Unlocked')}</TabsTrigger><TabsTrigger value="locked">{t('Locked')}</TabsTrigger></TabsList>
      </Tabs>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
        <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input aria-label={t('Search achievements')} placeholder={t('Search achievements...')} value={search} onChange={(event) => { setSearch(event.target.value); setVisibleCount(PAGE_SIZE); }} className="pl-9" /></div>
        <select aria-label={t('Filter by rarity')} value={rarity} onChange={(event) => { setRarity(event.target.value); setVisibleCount(PAGE_SIZE); }} className="h-9 rounded-md border bg-background px-3 text-sm"><option value="all">{t('All rarities')}</option>{Object.entries(RARITIES).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}</select>
      </div>
      {achievements.isPending ? <p>{t('Loading achievements…')}</p> : achievements.isError ? <div className="space-y-3"><p className="text-destructive">{t('Could not load achievements.')}</p><Button variant="outline" onClick={() => void achievements.refetch()}>{t('retry')}</Button></div> : !visible.length ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t('No achievements match these filters.')}</p> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {shown.map((achievement) => {
              const claimed = (achievements.data?.unlocked ?? []).find((item) => item.achievement_id === achievement.id);
              return (
                <article key={achievement.id} className={`flex gap-3 rounded-xl border bg-card p-4 ${claimed ? "border-primary/40" : ""}`}>
                  <div className={`mt-0.5 shrink-0 rounded-full p-1.5 ${claimed ? "bg-primary/15" : "bg-muted"}`}>{claimed ? <Check className="h-5 w-5 text-primary" /> : <Lock className="h-5 w-5 text-muted-foreground" />}</div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="break-words font-bold">{achievement.title}</h3><span className="shrink-0 text-xs font-semibold text-primary">{t(RARITIES[achievement.rarity as keyof typeof RARITIES])}</span></div>
                    <p className="break-words text-sm text-muted-foreground">{achievement.description}</p>
                    <p className="text-xs text-muted-foreground">{t(achievementActionLabel(achievement.action))} · {t('Goal: {count}', { count: achievement.target_count.toLocaleString(lang) })}</p>
                    {claimed && <p className="text-xs font-medium text-primary">{t('Unlocked on {date}', { date: new Date(claimed.unlocked_at).toLocaleDateString(lang) })}</p>}
                  </div>
                </article>
              );
            })}
          </div>
          {visibleCount < visible.length && <div className="text-center"><Button variant="outline" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>{t('Show {shown} of {remaining} more', { shown: Math.min(PAGE_SIZE, visible.length - visibleCount), remaining: visible.length - visibleCount })}</Button></div>}
        </>
      )}
    </section>
  );
}
