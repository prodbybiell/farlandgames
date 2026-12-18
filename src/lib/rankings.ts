import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export const RANKING_PERIODS = ['all', 'daily', 'weekly', 'monthly'] as const;
export type RankingPeriod = typeof RANKING_PERIODS[number];
export const normalizeRankingPeriod = (period?: string): RankingPeriod => RANKING_PERIODS.find(value => value === period) ?? 'all';
export const rankingQuery = (metric: 'farcoins' | 'games' | 'achievements', country: string | null, period: RankingPeriod) => queryOptions({
  queryKey: ['leaderboard', metric, country, period],
  queryFn: async () => {
    const { data, error } = await supabase.rpc('get_period_leaderboard', { _metric: metric, _period: period, ...(country ? { _country: country } : {}) });
    if (error) throw error;
    return data;
  },
  staleTime: 30_000,
});
