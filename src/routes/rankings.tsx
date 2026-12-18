import { createFileRoute } from '@tanstack/react-router';
import { Leaderboards } from '@/components/Leaderboards';
export const Route = createFileRoute('/rankings')({
  validateSearch: (s: Record<string, unknown>): { period?: string; region?: string } => ({ ...(typeof s['period'] === 'string' ? { period: s['period'] } : {}), ...(typeof s['region'] === 'string' ? { region: s['region'] } : {}) }),
  head: () => ({ meta: [{ title: 'Rankings — FarlandGames' }, { name: 'description', content: 'Top 100 de Farcoins, jogos comprados e conquistas, mundial ou por país.' }, { property: 'og:title', content: 'Rankings — FarlandGames' }, { property: 'og:description', content: 'Rankings mundiais e regionais, diários, semanais e mensais.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: RankingsPage,
});
function RankingsPage() {
  const { period, region } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <Leaderboards period={period} regional={region === 'country'} onChange={(next) => void navigate({ search: next, replace: true })} />;
}
