import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { useFavoriteIds, useToggleFavorite } from '@/lib/favorites';
import { Button } from '@/components/ui/button';

export function FavoriteButton({
  gameId,
  size = 'icon',
  className = '',
}: {
  gameId: string;
  size?: 'icon' | 'sm';
  className?: string;
}) {
  const { user } = useAuth();
  const { t } = usePrefs();
  const favorites = useFavoriteIds();
  const toggle = useToggleFavorite();
  const active = (favorites.data ?? []).includes(gameId);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info(t('signInFavorites'));
      return;
    }
    toggle.mutate(
      { gameId, isFavorite: active },
      {
        onSuccess: () => toast.success(active ? t('removedFavorite') : t('addedFavorite')),
        onError: (err) => toast.error((err as Error).message),
      },
    );
  };

  return (
    <Button
      type="button"
      variant={active ? 'default' : 'secondary'}
      size={size}
      disabled={toggle.isPending}
      onClick={handleClick}
      aria-pressed={active}
      aria-label={active ? t('removeFavorite') : t('addFavorite')}
      title={active ? t('removeFavorite') : t('addFavorite')}
      className={className}
    >
      <Heart className={`h-4 w-4 ${active ? 'fill-current' : ''}`} />
      {size === 'sm' && <span>{active ? t('favorited') : t('favorite')}</span>}
    </Button>
  );
}