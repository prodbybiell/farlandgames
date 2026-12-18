import { useEffect, useRef } from 'react';
import { Gamepad2, Play } from 'lucide-react';
import type { Game } from '@/lib/games';
import { Button } from '@/components/ui/button';
import { trailerSource } from '@/lib/festival-rules';
import { usePrefs } from '@/lib/i18n';

export function GameIntro({ game, onPlay }: { game: Game; onPlay: () => void }) {
  const trailer = trailerSource(game.preview_video_url);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { t } = usePrefs();

  useEffect(() => {
    const el = videoRef.current;
    if (!el || trailer?.kind !== 'video') return;
    el.defaultMuted = true;
    el.muted = true;
    void el.play().catch(() => {});
  }, [trailer?.kind, trailer?.url]);

  return <div className="relative flex h-full w-full flex-col items-center justify-center gap-3 overflow-hidden bg-card px-4 py-4 text-center" data-game-intro>
    {game.intro_background_url && <div className="pointer-events-none absolute inset-0"><img src={game.intro_background_url} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-background/80" /></div>}
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-3">
    {trailer?.kind === 'video' ? (
      <div className="relative flex max-h-[55%] max-w-[80%] items-center justify-center overflow-hidden rounded-lg select-none" data-trailer-locked onContextMenu={(e) => e.preventDefault()}>
        <video ref={videoRef} src={trailer.url} poster={game.thumbnail_url ?? undefined} autoPlay muted loop playsInline preload="auto" disablePictureInPicture controlsList="nodownload noplaybackrate noremoteplayback" tabIndex={-1} aria-hidden="true" className="pointer-events-none max-h-full w-auto max-w-full select-none object-contain" />
        <div className="absolute inset-0 z-10 cursor-default" aria-hidden="true" onClick={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()} />
      </div>
    ) : trailer?.kind === 'embed' ? (
      <div className="relative aspect-video max-h-[55%] w-full max-w-lg overflow-hidden rounded-lg select-none" data-trailer-locked onContextMenu={(e) => e.preventDefault()}>
        <iframe src={trailer.url} title={t('Trailer for {title}', { title: game.title })} className="pointer-events-none h-full w-full border-0" allow="autoplay; encrypted-media; picture-in-picture" tabIndex={-1} />
        <div className="absolute inset-0 z-10 cursor-default" aria-hidden="true" onClick={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()} />
      </div>
    )
      : game.thumbnail_url ? <img src={game.thumbnail_url} alt={game.title} width={512} height={512} fetchPriority="high" className="aspect-square max-h-[55%] w-auto max-w-[80%] rounded-2xl object-cover" />
      : <Gamepad2 className="h-16 w-16 shrink-0 text-primary" />}
    <h2 className="max-w-full break-words text-base font-bold sm:text-xl">{game.title}</h2>
    <Button size="sm" onClick={onPlay} className="shrink-0 rounded-lg px-6"><Play className="h-4 w-4" />{t('play')}</Button>
    </div>
  </div>;
}
