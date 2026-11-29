import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { recordPlay } from "@/lib/games";
import { BannedScreen } from "@/components/BannedScreen";
import { GameIntro } from '@/components/GameIntro';
import { waitsForPlay } from '@/lib/game-presentation';

export const Route = createFileRoute("/embed/$slug")({
  head: () => ({
    meta: [
      { title: "FarlandGames Embed" },
      { name: "description", content: "Embedded game from FarlandGames." },
      { property: "og:title", content: "FarlandGames Embed" },
      { property: "og:description", content: "Embedded game from FarlandGames." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmbedGame,
});

function EmbedGame() {
  const { slug } = Route.useParams();
  const { activeBan } = useAuth();
  const [html, setHtml] = useState<string | null>(null);
  const [startedGameId, setStartedGameId] = useState<string | null>(null);
  const { data: g, isLoading } = useQuery({
    queryKey: ["embed", slug],
    enabled: !activeBan,
    queryFn: async () => {
      const game = (await supabase.from("games").select("*").eq("slug", slug).eq("published", true).maybeSingle()).data;
      if (!game?.is_paid) return game ? { ...game, locked: false } : null;
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user.id;
      const owned = uid ? !!(await supabase.from("game_purchases").select("game_id").eq("game_id", game.id).eq("user_id", uid).maybeSingle()).data : false;
      return { ...game, locked: !owned };
    },
  });
  const waiting = !!g && waitsForPlay(g.show_play_button, g.id, startedGameId);
  useEffect(() => {
    if (g?.redirect_url && !g.locked && !waiting) (window.top ?? window).location.href = g.redirect_url;
  }, [g?.redirect_url, g?.locked, waiting]);

  useEffect(() => {
    if (!g || g.locked || waiting) return;
    recordPlay(g.id, null).catch(() => {});
    if (g.source_type === "html") fetch(g.source_url).then((r) => r.text()).then(setHtml);
  }, [g?.id, g?.locked, waiting]);

  if (activeBan) return <BannedScreen />;
  const box = "fixed inset-0 flex items-center justify-center bg-background text-muted-foreground";
  if (isLoading) return <div className={box}>Loading…</div>;
  if (!g) return <div className={box}>Game not found</div>;
  if (g.locked) return <div className={box}><a href={`/game/${g.slug}`} target="_top" className="text-center font-semibold text-foreground underline">🔒 Paid game · {Math.ceil(g.price ?? 0)} Farcoins</a></div>;
  if (waiting) return <div className="fixed inset-0"><GameIntro game={g} onPlay={() => setStartedGameId(g.id)} /></div>;
  return (
    <div className="fixed inset-0 bg-background">
      {g.source_type === "html" ? (
        html !== null ? <iframe title={g.title} srcDoc={html} className="h-full w-full border-0" allow="autoplay; fullscreen; gamepad" sandbox="allow-scripts allow-pointer-lock allow-same-origin" /> : <div className={box}>Loading…</div>
      ) : (
        <iframe title={g.title} src={g.source_url} className="h-full w-full border-0" allow="autoplay; fullscreen; gamepad" allowFullScreen />
      )}
      <a href={`/game/${g.slug}`} target="_blank" rel="noopener" className="absolute bottom-2 right-2 rounded-md bg-card/80 px-2 py-1 text-xs font-semibold text-foreground ring-1 ring-border">FarlandGames</a>
    </div>
  );
}
