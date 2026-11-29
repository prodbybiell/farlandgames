import { Gamepad2, Play } from 'lucide-react';
import type { Game } from '@/lib/games';
import { Button } from '@/components/ui/button';

export function GameIntro({ game, onPlay }: { game: Game; onPlay: () => void }) {
  return <div className="flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden bg-card px-4 py-4 text-center" data-game-intro>
    {game.preview_video_url ? <video src={game.preview_video_url} poster={game.thumbnail_url ?? undefined} controls playsInline preload="metadata" className="max-h-[55%] w-auto max-w-[80%] object-contain" />
      : game.thumbnail_url ? <img src={game.thumbnail_url} alt={game.title} className="max-h-[55%] w-auto max-w-[80%] object-contain" />
      : <Gamepad2 className="h-16 w-16 shrink-0 text-primary" />}
    <h2 className="max-w-full break-words text-base font-bold sm:text-xl">{game.title}</h2>
    <Button size="sm" onClick={onPlay} className="shrink-0 rounded-full px-6"><Play className="h-4 w-4" />Play</Button>
  </div>;
}