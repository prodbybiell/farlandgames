import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gamepad2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { catKey, fetchRecent } from "@/lib/games";
import { GameGrid } from "@/components/GameCard";
import { AdvertisingPlacement } from '@/components/AdvertisingPlacement';
import { DailyTasks } from '@/components/DailyTasks';

export const Route = createFileRoute("/home")({
  validateSearch: (s: Record<string, unknown>): { q?: string | undefined; category?: string | undefined } => ({
    q: typeof s["q"] === "string" ? s["q"] : undefined,
    category: typeof s["category"] === "string" ? s["category"] : undefined,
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
  const { q, category } = Route.useSearch();
  const { t } = usePrefs();
  const { user, ready } = useAuth();
  const games = useQuery({
    queryKey: ["games"],
    queryFn: async () => (await supabase.from("games").select("*").eq("published", true).order("created_at", { ascending: false })).data ?? [],
  });
  const recent = useQuery({ queryKey: ["recent", user?.id ?? null], queryFn: () => fetchRecent(user?.id ?? null), enabled: ready });

  const all = games.data ?? [];
  const term = (q ?? "").toLowerCase().trim();
  const filtered = all.filter((g) => (!category || g.category === category) && (!term || g.title.toLowerCase().includes(term)));
  const filtering = !!term || !!category;

  return (
    <div className="space-y-10">
      {!filtering && <DailyTasks />}
      {!filtering && !!recent.data?.length && (
        <section>
          <h2 className="mb-4 text-xl font-bold">{t("recent")}</h2>
          <GameGrid games={recent.data.slice(0, 5)} />
        </section>
      )}
      <section>
        <h2 className="mb-4 text-xl font-bold">{category ? t(catKey(category)) : t("allGames")}</h2>
        {games.isLoading ? (
          <p className="text-muted-foreground">{t("loading")}</p>
        ) : filtered.length ? (
          <GameGrid games={filtered} />
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card py-20 text-center">
            <Gamepad2 className="mb-4 h-14 w-14 text-primary" />
            <p className="text-lg font-semibold">{all.length && filtering ? t("noResults") : t("empty")}</p>
          </div>
        )}
      </section>
      {!filtering && filtered.length > 0 && <AdvertisingPlacement placement="home" />}
    </div>
  );
}
