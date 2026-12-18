import { createFileRoute } from '@tanstack/react-router';
import { normalizeRankingPeriod, rankingQuery } from '@/lib/rankings';
import { Leaderboards } from '@/components/Leaderboards';
export const Route = createFileRoute('/rankings')({
  validateSearch: (s: Record<string, unknown>): { period?: string; region?: string } => ({ ...(typeof s['period'] === 'string' ? { period: s['period'] } : {}), ...(typeof s['region'] === 'string' ? { region: s['region'] } : {}) }),
  loaderDeps: ({ search }) => ({ period: search.period, region: search.region }),
  loader: async ({ context, deps }) => { if (deps.region !== 'country') await Promise.all((['farcoins', 'games', 'achievements'] as const).map(metric => context.queryClient.ensureQueryData(rankingQuery(metric, null, normalizeRankingPeriod(deps.period))))); },
  errorComponent: () => <p role="alert">Não foi possível carregar os rankings. Recarregue para tentar novamente.</p>,
  notFoundComponent: () => <p>Rankings não encontrados.</p>,
  head: () => ({ meta: [{ title: 'Rankings — FarlandGames' }, { name: 'description', content: 'Top 100 de Farcoins, jogos comprados e conquistas, mundial ou por país.' }, { property: 'og:title', content: 'Rankings — FarlandGames' }, { property: 'og:description', content: 'Rankings mundiais e regionais, diários, semanais e mensais.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: RankingsPage,
});
function RankingsPage() {
  const { period, region } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <Leaderboards period={period} regional={region === 'country'} onChange={(next) => void navigate({ search: next, replace: true })} />;
}
