import { Link } from "@tanstack/react-router";
import { Gamepad2 } from "lucide-react";
import { GameActivity } from '@/components/GameActivity';
import { PaidGameBadge } from '@/components/PaidGameBadge';
import { FavoriteButton } from '@/components/FavoriteButton';
import { usePrefs } from "@/lib/i18n";
import { catKey, type Game } from "@/lib/games";

export function GameCard({ game }: { game: Game }) {
  const { t } = usePrefs();
  return (
    <Link to="/game/$slug" params={{ slug: game.slug }} className="group block overflow-hidden rounded-xl bg-card ring-1 ring-border transition hover:ring-primary hover:shadow-glow">
      <div className="relative aspect-video overflow-hidden bg-muted">
        {game.thumbnail_url ? (
          <img src={game.thumbnail_url} alt={game.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110" />
        ) : (
          <div className="flex h-full items-center justify-center bg-brand-gradient transition-transform duration-300 group-hover:scale-110"><Gamepad2 className="h-10 w-10 text-primary-foreground" /></div>
        )}
        <FavoriteButton gameId={game.id} className="absolute right-2 top-2 h-8 w-8 rounded-full bg-background/80 backdrop-blur hover:bg-background" />
      </div>
      <div className="flex items-center justify-between gap-2 p-3">
        <h3 className="truncate text-sm font-semibold">{game.title}</h3>
        <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">{t(catKey(game.category))}</span>
      </div>
      <div className="px-3 pb-3">
        {game.is_paid && <div className="mb-2"><PaidGameBadge paid={game.is_paid} price={game.price} /></div>}
        <GameActivity id={game.id} />
      </div>
      <p className="break-words px-3 pb-3 text-xs text-muted-foreground">{t('by')}: {game.author_name}</p>
    </Link>
  );
}

export function GameGrid({ games }: { games: Game[] }) {
  return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{games.map((g) => <GameCard key={g.id} game={g} />)}</div>;
}
