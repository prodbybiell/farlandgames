import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type ActivityCounts = { playing: number; visits: number; likes: number; dislikes: number };

export function keepIncreasing(previous: ActivityCounts | undefined, next: ActivityCounts): ActivityCounts {
  return {
    playing: Math.max(previous?.playing ?? 0, next.playing),
    visits: Math.max(previous?.visits ?? 0, next.visits),
    likes: Math.max(previous?.likes ?? 0, next.likes),
    dislikes: Math.max(previous?.dislikes ?? 0, next.dislikes),
  };
}

export function useGameActivity() {
  return useQuery({
    queryKey: ['shared-game-activity'],
    refetchInterval: 5000,
    staleTime: 4000,
    structuralSharing: (old, next) => {
      const previous = old as Record<string, ActivityCounts> | undefined;
      const incoming = next as Record<string, ActivityCounts>;
      return Object.fromEntries(Object.entries(incoming).map(([id, counts]) => [id, keepIncreasing(previous?.[id], counts)]));
    },
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_game_activity');
      if (error) throw error;
      return Object.fromEntries((data ?? []).map(row => [row.game_id, { playing: row.playing, visits: row.visits, likes: row.likes, dislikes: row.dislikes }]));
    },
  });
}