import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { adDestination, type AdWithGame } from '@/lib/advertising';
import { usePrefs } from '@/lib/i18n';

export function AdvertisingPlacement({ placement }: { placement: 'home' | 'game' }) {
  const { t } = usePrefs();
  const { data: ad } = useQuery({
    queryKey: ['site-ads', 'published', placement],
    queryFn: async (): Promise<AdWithGame | null> => {
      const { data, error } = await supabase
        .from('site_ads')
        .select('*, game:games!site_ads_game_id_fkey(slug, title)')
        .eq('published', true)
        .in('placement', [placement, 'both'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (!ad) return null;
  const destination = adDestination(ad);
  if (!destination) return null;

  const content = <>
    <img
      src={ad.image_url}
      alt=""
      loading="lazy"
      width={1200}
      height={300}
      className="aspect-[4/1] w-full rounded-lg object-cover"
    />
    <span className="mt-2 block text-sm font-semibold text-foreground">{ad.name}</span>
  </>;

  return (
    <aside aria-label={t('advertising')} className="rounded-xl border bg-card p-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t('advertising')}</p>
      {destination.kind === 'game' ? (
        <Link to="/game/$slug" params={{ slug: destination.slug }} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {content}
        </Link>
      ) : (
        <a href={destination.url} target="_blank" rel="sponsored noopener noreferrer" className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {content}
        </a>
      )}
    </aside>
  );
}
