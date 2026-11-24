import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { usePrefs } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { fetchRecent } from "@/lib/games";
import { GameGrid } from "@/components/GameCard";

export const Route = createFileRoute("/recent")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Recently Played — FarlandGames" },
      { name: "description", content: "The games you played most recently on FarlandGames." },
      { property: "og:title", content: "Recently Played — FarlandGames" },
      { property: "og:description", content: "The games you played most recently on FarlandGames." },
    ],
  }),
  component: Recent,
});

function Recent() {
  const { t } = usePrefs();
  const { user, ready } = useAuth();
  const recent = useQuery({ queryKey: ["recent", user?.id ?? null], queryFn: () => fetchRecent(user?.id ?? null), enabled: ready });
  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">{t("recent")}</h1>
      {recent.data?.length ? <GameGrid games={recent.data} /> : (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card py-16 text-center text-muted-foreground">
          <Clock className="mb-3 h-10 w-10" />{t("noRecent")}
        </div>
      )}
    </div>
  );
}
