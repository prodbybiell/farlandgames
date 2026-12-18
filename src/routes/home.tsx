import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Flame, Gamepad2, Heart, Sparkles, Star, Shuffle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { catKey, fetchRecent, CATEGORIES, randomGame } from "@/lib/games";
import { computeHomeSections, useFavoriteCounts, useFavoriteIds } from "@/lib/favorites";
import { GameGrid } from "@/components/GameCard";
import { AdvertisingPlacement } from '@/components/AdvertisingPlacement';
import { DailyTasks } from '@/components/DailyTasks';
import { FestivalHome } from '@/components/FestivalHome';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute("/home")({
  validateSearch: (s: Record<string, unknown>): { q?: string | undefined; category?: string | undefined; section?: string | undefined } => ({
    q: typeof s["q"] === "string" ? s["q"] : undefined,
    category: typeof s["category"] === "string" ? s["category"] : undefined,
    section: typeof s["section"] === "string" ? s["section"] : undefined,
  }),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "FarlandGames — Free Online Browser Games" },
      { name: "description", content: "Play free browser games instantly on FarlandGames. No downloads, just fun." },
      { property: "og:title", content: "FarlandGames — Free Online Browser Games" },
      { property: "og:description", content: "Play free browser games instantly on FarlandGames." },
    ],
  }),
  component: Home,
});

function Home() {
  const { q, category, section } = Route.useSearch();
  const { t } = usePrefs();
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const games = useQuery({
    queryKey: ["games"],
    queryFn: async () => (await supabase.from("games").select("*").eq("published", true).order("created_at", { ascending: false })).data ?? [],
  });
  const recent = useQuery({ queryKey: ["recent", user?.id ?? null], queryFn: () => fetchRecent(user?.id ?? null), enabled: ready });
  const favoriteIds = useFavoriteIds();
  const favoriteCounts = useFavoriteCounts();

  const all = games.data ?? [];
  const term = (q ?? "").toLowerCase().trim();
  const filtered = all.filter((g) => (!category || g.category === category) && (!term || g.title.toLowerCase().includes(term)));
  const sections = computeHomeSections(all, recent.data ?? [], favoriteIds.data ?? [], favoriteCounts.data ?? {});
  const favoritesOnly = section === 'favorites';
  const filtering = !!term || !!category || favoritesOnly;

  return (
    <div className="space-y-10">
      <div className="flex justify-end"><Button variant="outline" disabled={!all.length} onClick={() => { const game = randomGame(all); if (game) void navigate({ to: '/game/$slug', params: { slug: game.slug } }); }}><Shuffle />Escolher jogo aleatório</Button></div>
      {!filtering && <FestivalHome />}
      {!filtering && <DailyTasks />}
      {!filtering && !!recent.data?.length && (
        <section>
          <h2 className="mb-4 text-xl font-bold">{t("continuePlaying")}</h2>
          <GameGrid games={recent.data.slice(0, 5)} /><div className="mt-5"><AdvertisingPlacement placement="home" /></div>
        </section>
      )}
      {!filtering && (user || sections.favorites.length > 0) && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Heart className="h-5 w-5 text-primary" />{t("favoriteGames")}</h2>
          {sections.favorites.length > 0 ? (
            <><GameGrid games={sections.favorites} /><div className="mt-5"><AdvertisingPlacement placement="home" /></div></>
          ) : (
            <p className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">{t("noFavorites")}</p>
          )}
        </section>
      )}
      {!filtering && sections.popular.length > 0 && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Flame className="h-5 w-5 text-primary" />{t("popularGames")}</h2>
          <GameGrid games={sections.popular.slice(0, 5)} /><div className="mt-5"><AdvertisingPlacement placement="home" /></div>
        </section>
      )}
      {!filtering && sections.recommended.length > 0 && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Sparkles className="h-5 w-5 text-primary" />{t("recommendedGames")}</h2>
          <GameGrid games={sections.recommended.slice(0, 5)} /><div className="mt-5"><AdvertisingPlacement placement="home" /></div>
        </section>
      )}
      {!filtering && sections.topRated.length > 0 && (
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><Star className="h-5 w-5 text-primary" />{t("topRatedGames")}</h2>
          <GameGrid games={sections.topRated.slice(0, 5)} /><div className="mt-5"><AdvertisingPlacement placement="home" /></div>
        </section>
      )}
      <section>
        <h2 className="mb-4 text-xl font-bold">{favoritesOnly ? t('favoriteGames') : category ? t(catKey(category)) : t("recentlyAdded")}</h2>
        {games.isLoading ? (
          <p className="text-muted-foreground">{t("loading")}</p>
        ) : favoritesOnly ? (
          sections.favorites.length ? <><GameGrid games={sections.favorites} /><div className="mt-5"><AdvertisingPlacement placement="home" /></div></> : <p className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">{t('noFavorites')}</p>
        ) : filtered.length ? (
          <GameGrid games={filtered} />
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card py-20 text-center">
            <Gamepad2 className="mb-4 h-14 w-14 text-primary" />
            <p className="text-lg font-semibold">{all.length && filtering ? t("noResults") : t("empty")}</p>
          </div>
        )}
        {!filtering && filtered.length > 0 && <div className="mt-5"><AdvertisingPlacement placement="home" /></div>}
      </section>
      {filtering && filtered.length > 0 && <AdvertisingPlacement placement="home" />}
      {!filtering && CATEGORIES.map(cat => {
        const categoryGames = all.filter(game => game.category === cat);
        if (!categoryGames.length) return null;
        return <section key={cat} className="space-y-5"><h2 className="text-xl font-bold">{t(catKey(cat))}</h2><GameGrid games={categoryGames} /><AdvertisingPlacement placement="home" /></section>;
      })}
    </div>
  );
}
