import type { Game } from '@/lib/games';
import { normalizeStoreLink } from '@/lib/store-links';
import apple from '@/assets/app-store-badge.asset.json';
import play from '@/assets/play-store-badge.asset.json';

export function GameStoreLinks({ game }: { game: Pick<Game, 'play_store_url' | 'app_store_url'> }) {
  const links = [
    { value: game.play_store_url, store: 'play' as const, name: 'Google Play', image: play.url },
    { value: game.app_store_url, store: 'apple' as const, name: 'App Store', image: apple.url },
  ].flatMap(item => { try { const href = normalizeStoreLink(item.value, item.store); return href ? [{ ...item, href }] : []; } catch { return []; } });
  if (!links.length) return null;
  return <div aria-label="Lojas do jogo" className="mt-10 flex flex-wrap gap-4">{links.map(item => <a key={item.store} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.name} className="rounded-lg focus-visible:outline-2 focus-visible:outline-ring"><img src={item.image} alt={item.name} width={1920} height={569} loading="lazy" className="h-auto w-52 max-w-full" /></a>)}</div>;
}
