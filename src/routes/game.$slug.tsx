import { useEffect, useState } from "react";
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
import { detectDevice, isCompatible, gameTabTitle } from "@/lib/device-compatibility";
import { FriendChat } from '@/components/FriendChat';
import { GameWindowExit } from '@/components/GameWindowExit';
import { GameStoreLinks } from '@/components/GameStoreLinks';
import { GameDetails } from '@/components/GameDetails';
import { GameGrid } from '@/components/GameCard';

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
  const [device, setDevice] = useState<string | null>(null);
  useEffect(() => setDevice(detectDevice(navigator.userAgent,navigator.maxTouchPoints)), []);
  const [startedGameId, setStartedGameId] = useState<string | null>(null);
  const [windowed, setWindowed] = useState(false);

  const game = useQuery({ queryKey: ["game", slug], queryFn: async () => (await supabase.from("games").select("*").eq("slug", slug).maybeSingle()).data });
  const g = game.data;
  const recommendations = useQuery({
    queryKey: ['game-recommendations', g?.id],
    enabled: !!g,
    queryFn: async () => {
      if (!g) return [];
      const { data, error } = await supabase.from('games').select('*').eq('published', true).neq('id', g.id).order('created_at', { ascending: false }).order('id', { ascending: true }).limit(8);
      if (error) throw error;
      return data ?? [];
    },
  });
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

  const compatible = !!g && !!device && isCompatible(g.compatible_devices,device);
  useEffect(() => {if(g) document.title=gameTabTitle(g.title,g.tab_title);},[g?.title,g?.tab_title]);
  useEffect(() => setWindowed(false), [g?.id]);
  useEffect(() => {
    if (!windowed) return;
    const bodyOverflow = document.body.style.overflow;
    const rootOverflow = document.documentElement.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setWindowed(false); };
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.dataset["gameWindow"] = 'true';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = rootOverflow;
      delete document.documentElement.dataset["gameWindow"];
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [windowed]);

  if (game.isLoading) return <p className="text-muted-foreground">{t("loading")}</p>;
  if (!g) return <p className="text-lg">{t("notFound")}</p>;

  return (
    <div className="mx-auto max-w-5xl">
      <div data-game-window={windowed ? 'true' : undefined} className={windowed ? 'fixed inset-0 z-[70] h-[100dvh] w-screen overflow-hidden bg-card' : 'h-[280px] w-full overflow-hidden rounded-xl bg-card ring-1 ring-border shadow-glow sm:aspect-video sm:h-auto'}>
        {!device ? <p className="p-6">Verificando dispositivo…</p> : !compatible ? <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center"><h2 className="text-xl font-bold">Dispositivo incompatível</h2><p>Este jogo funciona em: {g.compatible_devices.join(", ")}. Dispositivo identificado: {device}.</p></div> : locked ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <Lock className="h-10 w-10 text-primary" />
            <p className="text-lg font-semibold">{t("paidGame")} · {cost} Farcoins</p>
            {!user ? <Button asChild><Link to="/auth">{t("signInToBuy")}</Link></Button>
            : owned.isPending || coins.isPending ? <p className="text-muted-foreground">{t("loading")}</p>
            : (coins.data ?? 0) >= cost ? <Button disabled={buying} onClick={buy}><Coins />{t("buyFor")} {cost} Farcoins</Button>
            : <><p className="max-w-md text-sm text-muted-foreground">{t("notEnoughCoins")} ({coins.data ?? 0}/{cost})</p><Button asChild variant="outline"><Link to="/home" search={{}}>{t("dailyTasks")}</Link></Button></>}
          </div>
        ) : <iframe title={g.title} src={`/embed/${encodeURIComponent(g.slug)}`} className="h-full w-full border-0" allow="autoplay; fullscreen; gamepad" allowFullScreen />}

        {windowed && <GameWindowExit title={g.title} thumbnailUrl={g.thumbnail_url} onExit={() => setWindowed(false)} />}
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
          <Button disabled={locked || !compatible || windowed} onClick={() => setWindowed(true)}><Maximize />{t("fullscreen")}</Button>
        </div>
      </div>
      <GameDetails game={g} />
      <GameStoreLinks game={g} />
      <section aria-labelledby="game-recommendations" className="mt-12 space-y-5">
        <h2 id="game-recommendations" className="text-2xl font-bold sm:text-3xl">{t('You might like it')}</h2>
        {recommendations.isPending ? <p className="text-muted-foreground">{t('loading')}</p> : recommendations.isError ? <div className="space-y-3"><p className="text-muted-foreground">{t('loadError')}</p><Button variant="outline" onClick={() => void recommendations.refetch()}>{t('retry')}</Button></div> : recommendations.data?.length ? <GameGrid games={recommendations.data} /> : <p className="text-muted-foreground">{t('No other games published yet.')}</p>}
      </section>
      <GameChat key={g.id} gameId={g.id} title={g.title} />
      <AdvertisingPlacement placement="game" />
    </div>
  );
}
