import { Gamepad2, Play } from 'lucide-react';
import type { Game } from '@/lib/games';
import { Button } from '@/components/ui/button';
import { trailerSource } from '@/lib/festival-rules';

export function GameIntro({ game, onPlay }: { game: Game; onPlay: () => void }) {
  const trailer = trailerSource(game.preview_video_url);
  return <div className="relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden bg-card px-4 py-4 text-center" data-game-intro>
    {game.intro_background_url && <div className="pointer-events-none absolute inset-0"><img src={game.intro_background_url} alt="" className="h-full w-full object-cover"/><div className="absolute inset-0 bg-background/80"/></div>}
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-3">
    {trailer?.kind === 'video' ? <video src={trailer.url} poster={game.thumbnail_url ?? undefined} controls playsInline preload="metadata" className="max-h-[55%] w-auto max-w-[80%] object-contain" />
      : trailer?.kind === 'embed' ? <iframe src={trailer.url} title={`Trailer de ${game.title}`} className="aspect-video max-h-[55%] w-full max-w-lg" allow="encrypted-media; picture-in-picture" allowFullScreen />
      : game.thumbnail_url ? <img src={game.thumbnail_url} alt={game.title} className="max-h-[55%] w-auto max-w-[80%] object-contain" />
      : <Gamepad2 className="h-16 w-16 shrink-0 text-primary" />}
    {trailer?.kind === 'link' && <Button asChild size="sm" variant="outline"><a href={trailer.url} target="_blank" rel="noopener noreferrer">Ver trailer</a></Button>}
    <h2 className="max-w-full break-words text-base font-bold sm:text-xl">{game.title}</h2>
    <Button size="sm" onClick={onPlay} className="shrink-0 rounded-lg px-6"><Play className="h-4 w-4" />Play</Button>
    </div>
  </div>;
}