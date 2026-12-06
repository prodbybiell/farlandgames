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
import { FavoriteButton } from '@/components/FavoriteButton';
import { Link } from "@tanstack/react-router";
import { Coins, Lock } from "lucide-react";
import { toast } from "sonner";
import { useFarcoins } from "@/lib/farcoins";
import { GameChat } from '@/components/GameChat';
import { GameIntro } from '@/components/GameIntro';
import { waitsForPlay } from '@/lib/game-presentation';
import { FriendChat } from '@/components/FriendChat';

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
  const [startedGameId, setStartedGameId] = useState<string | null>(null);

  const game = useQuery({ queryKey: ["game", slug], queryFn: async () => (await supabase.from("games").select("*").eq("slug", slug).maybeSingle()).data });
  const g = game.data;
  const coins = useFarcoins();
  const [buying, setBuying] = useState(false);
  const owned = useQuery({ queryKey: ["purchase", g?.id, user?.id], enabled: !!g?.is_paid && !!user, queryFn: async () => {
    if (!g || !user) return false;
    const { data, error } = await supabase.from("game_purchases").select("game_id").eq("game_id", g.id).eq("user_id", user.id).maybeSingle();
    if (error) throw error; return !!data;
  }});
  const cost = Math.ceil(g?.price ?? 0);
  const locked = !!g?.is_paid && !owned.data;
  const waiting = !!g && waitsForPlay(g.show_play_button, g.id, startedGameId);
  const buy = async () => {
    if (!g || !user) return; setBuying(true);
    try { const { data, error } = await supabase.rpc("purchase_game", { _game_id: g.id }); if (error) throw error;
      qc.setQueryData(["farcoins", user.id], data); qc.setQueryData(["purchase", g.id, user.id], true); toast.success(t("purchased")); }
    catch (e) { toast.error((e as Error).message.includes("not_enough") ? t("notEnoughCoins") : (e as Error).message); } finally { setBuying(false); }
  };

  useEffect(() => {
    if (g?.redirect_url && !locked && !waiting) (window.top ?? window).location.href = g.redirect_url;
  }, [g?.redirect_url, locked, waiting]);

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
    if (g?.source_type !== 'html' || locked || waiting) return;
    const controller = new AbortController();
    fetch(g.source_url, { signal: controller.signal }).then((r) => r.text()).then(setHtml).catch(e => { if (!controller.signal.aborted) toast.error((e as Error).message); });
    return () => controller.abort();
  }, [g?.id, g?.source_url, locked, waiting]);

  if (game.isLoading) return <p className="text-muted-foreground">{t("loading")}</p>;
  if (!g) return <p className="text-lg">{t("notFound")}</p>;

  return (
    <div className="mx-auto max-w-5xl">
      <div ref={frameWrap} className="aspect-video min-h-[280px] overflow-hidden rounded-xl bg-card ring-1 ring-border shadow-glow sm:min-h-0">
        {locked ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <Lock className="h-10 w-10 text-primary" />
            <p className="text-lg font-semibold">{t("paidGame")} · {cost} Farcoins</p>
            {!user ? <Button asChild><Link to="/auth">{t("signInToBuy")}</Link></Button>
            : owned.isPending || coins.isPending ? <p className="text-muted-foreground">{t("loading")}</p>
            : (coins.data ?? 0) >= cost ? <Button disabled={buying} onClick={buy}><Coins />{t("buyFor")} {cost} Farcoins</Button>
            : <><p className="max-w-md text-sm text-muted-foreground">{t("notEnoughCoins")} ({coins.data ?? 0}/{cost})</p><Button asChild variant="outline"><Link to="/home" search={{}}>{t("dailyTasks")}</Link></Button></>}
          </div>
        ) : waiting ? <GameIntro game={g} onPlay={() => setStartedGameId(g.id)} /> : g.source_type === "html" ? (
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
          <div className="mt-2"><GameActivity id={g.id} interactive /></div>
          <p className="mt-2 break-words text-sm text-muted-foreground">{t('by')}: {g.author_name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FavoriteButton gameId={g.id} size="sm" />
          <FriendChat gameId={g.id} />
          <Button disabled={locked} onClick={() => frameWrap.current?.requestFullscreen()}><Maximize />{t("fullscreen")}</Button>
        </div>
      </div>
      {g.description && <p className="mt-4 whitespace-pre-line text-muted-foreground">{g.description}</p>}
      <GameChat key={g.id} gameId={g.id} title={g.title} />
      <AdvertisingPlacement placement="game" />
    </div>
  );
}
