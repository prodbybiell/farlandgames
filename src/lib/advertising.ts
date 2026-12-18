import type { Tables } from '@/integrations/supabase/types';

export const AD_PLAN = {
  home: { maximum: 1, location: 'after-each-category' },
  game: { maximum: 1, location: 'after-description' },
  popups: false,
  interruptPlayer: false,
} as const;

export type SiteAd = Tables<'site_ads'>;
export type AdWithGame = SiteAd & {
  game: { slug: string; title: string } | null;
};

export type AdDestination =
  | { kind: 'game'; slug: string }
  | { kind: 'external'; url: string };

export function adDestination(ad: Pick<AdWithGame, 'game' | 'target_url'>): AdDestination | null {
  if (ad.game?.slug) return { kind: 'game', slug: ad.game.slug };
  if (ad.target_url && /^https?:\/\//.test(ad.target_url)) return { kind: 'external', url: ad.target_url };
  return null;
}
