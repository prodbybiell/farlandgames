import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import type { Game } from '@/lib/games';

export function useFavoriteIds() {
  const { user, activeBan } = useAuth();
  return useQuery({
    queryKey: ['favorites', user?.id ?? null],
    enabled: !!user && !activeBan,
    queryFn: async () => {
      if (!user) return [] as string[];
      const { data, error } = await supabase
        .from('game_favorites')
        .select('game_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => r.game_id);
    },
  });
}

export function useFavoriteCounts() {
  return useQuery({
    queryKey: ['favorite-counts'],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_game_favorite_counts');
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const r of data ?? []) {
        map[r.game_id] = Number(r.favorite_count ?? 0);
      }
      return map;
    },
  });
}

export function useToggleFavorite() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ gameId, isFavorite }: { gameId: string; isFavorite: boolean }) => {
      if (!user) throw new Error('sign_in_required');
      if (isFavorite) {
        const { error } = await supabase.from('game_favorites').delete().eq('user_id', user.id).eq('game_id', gameId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('game_favorites').insert({ user_id: user.id, game_id: gameId });
        if (error && error.code !== '23505') throw error;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['favorites'] });
      void qc.invalidateQueries({ queryKey: ['favorite-counts'] });
    },
  });
}

export function computeHomeSections(
  allGames: Game[],
  recentGames: Game[],
  favoriteIds: string[],
  favoriteCounts: Record<string, number>,
) {
  const byId = new Map(allGames.map((g) => [g.id, g]));
  const favorites = favoriteIds.map((id) => byId.get(id)).filter((g): g is Game => !!g);

  const popular = [...allGames]
    .sort((a, b) => (b.plays + b.player_count * 2) - (a.plays + a.player_count * 2))
    .slice(0, 10);

  const topRated = [...allGames]
    .sort((a, b) => {
      const favDiff = (favoriteCounts[b.id] ?? 0) - (favoriteCounts[a.id] ?? 0);
      if (favDiff !== 0) return favDiff;
      if (b.player_count !== a.player_count) return b.player_count - a.player_count;
      return b.plays - a.plays;
    })
    .slice(0, 10);

  const preferredCategories = new Set<string>([
    ...favorites.map((g) => g.category),
    ...recentGames.map((g) => g.category),
  ]);
  const seenIds = new Set<string>([...recentGames.map((g) => g.id)]);
  const recommended = [...allGames]
    .sort((a, b) => {
      const prefB = preferredCategories.has(b.category) ? 2 : 0;
      const prefA = preferredCategories.has(a.category) ? 2 : 0;
      const freshB = seenIds.has(b.id) ? 0 : 1;
      const freshA = seenIds.has(a.id) ? 0 : 1;
      if (prefB + freshB !== prefA + freshA) return (prefB + freshB) - (prefA + freshA);
      return ((favoriteCounts[b.id] ?? 0) * 5 + b.plays) - ((favoriteCounts[a.id] ?? 0) * 5 + a.plays);
    })
    .slice(0, 10);

  return { favorites, popular, recommended, topRated };
}