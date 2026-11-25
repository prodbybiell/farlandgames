import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Maximize } from "lucide-react";
import { GameActivity } from '@/components/GameActivity';
import { AdvertisingPlacement } from '@/components/AdvertisingPlacement';
import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { catKey, recordPlay } from "@/lib/games";
import { Button } from "@/components/ui/button";
import { PaidGameBadge } from '@/components/PaidGameBadge';

export const Route = createFileRoute("/game/$slug")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Play — FarlandGames" },
      { name: "description", content: "Discover and play this browser game on FarlandGames." },
      { property: "og:title", content: "Play — FarlandGames" },
      { property: "og:description", content: "Discover and play this browser game on FarlandGames." },
    ],
  }),
  component: PlayGame,
});

function PlayGame() {
  const { slug } = Route.useParams();
  const { t } = usePrefs();
  const { user, ready } = useAuth();
  const qc = useQueryClient();
  const frameWrap = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState<string | null>(null);

  const game = useQuery({ queryKey: ["game", slug], queryFn: async () => (await supabase.from("games").select("*").eq("slug", slug).maybeSingle()).data });
  const g = game.data;

  useEffect(() => {
    if (g?.redirect_url) (window.top ?? window).location.href = g.redirect_url;
  }, [g?.redirect_url]);

  useEffect(() => {
    if (!g || !ready) return;
    recordPlay(g.id, user?.id ?? null).then(() => {
      qc.invalidateQueries({ queryKey: ["recent"] });
      qc.invalidateQueries({ queryKey: ["game", slug] });
      qc.invalidateQueries({ queryKey: ["games"] });
    });
  }, [g?.id, ready, user?.id]);

  useEffect(() => {
    setHtml(null);
    if (g?.source_type === "html") fetch(g.source_url).then((r) => r.text()).then(setHtml);
  }, [g?.id]);

  if (game.isLoading) return <p className="text-muted-foreground">{t("loading")}</p>;
  if (!g) return <p className="text-lg">{t("notFound")}</p>;

  return (
    <div className="mx-auto max-w-5xl">
      <div ref={frameWrap} className="aspect-video overflow-hidden rounded-xl bg-card ring-1 ring-border shadow-glow">
        {g.source_type === "html" ? (
          html !== null ? <iframe title={g.title} srcDoc={html} className="h-full w-full" allow="autoplay; fullscreen; gamepad" sandbox="allow-scripts allow-pointer-lock allow-same-origin" /> : <div className="flex h-full items-center justify-center text-muted-foreground">{t("loading")}</div>
        ) : (
          <iframe title={g.title} src={g.source_url} className="h-full w-full" allow="autoplay; fullscreen; gamepad" allowFullScreen />
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{g.title}</h1>
          <div className="mt-2"><PaidGameBadge paid={g.is_paid} price={g.price} /></div>
          {g.is_paid && <p className="mt-2 text-sm text-muted-foreground">{t('mustBuy')}</p>}
          <span className="mt-2 inline-block rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">{t(catKey(g.category))}</span>
          <div className="mt-2"><GameActivity id={g.id} /></div>
          <p className="mt-2 break-words text-sm text-muted-foreground">{t('by')}: {g.author_name}</p>
        </div>
        <Button onClick={() => frameWrap.current?.requestFullscreen()}><Maximize />{t("fullscreen")}</Button>
      </div>
      {g.description && <p className="mt-4 whitespace-pre-line text-muted-foreground">{g.description}</p>}
      <AdvertisingPlacement placement="game" />
    </div>
  );
}
