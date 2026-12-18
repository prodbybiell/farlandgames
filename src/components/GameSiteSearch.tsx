import { ExternalLink, Search } from 'lucide-react';
import { filterGameSites } from '@/lib/game-sites';
import { usePrefs } from '@/lib/i18n';
import { Input } from '@/components/ui/input';

const DESCRIPTION_KEYS: Record<string, string> = {
  Poki: 'Catalog of casual, action, racing and puzzle games.',
  CrazyGames: 'Browser games by category, including multiplayer and sports.',
  'itch.io HTML5': 'Independent games that run in the browser.',
  GameMonetize: 'Catalog for publishers; confirm the license and embedding permission for each game.',
  GameDistribution: 'Catalog for portals; review the distribution terms.',
};

export function GameSiteSearch({ query, onQueryChange }: { query: string; onQueryChange: (value: string) => void }) {
  const sites = filterGameSites(query);
  const { t } = usePrefs();

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="text-xl font-bold">{t('Find game websites')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('Search external catalogs by name or game type. Before adding a game, confirm that the website allows embedding.')}</p>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input aria-label={t('Search game websites')} placeholder={t('Example: puzzle, HTML5, multiplayer…')} className="pl-9" value={query} onChange={event => onQueryChange(event.target.value)} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {sites.map(site => (
          <a key={site.name} href={site.url} target="_blank" rel="noopener noreferrer" className="group rounded-xl border p-4 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">{site.name}</h3><ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" /></div>
            <p className="mt-1 text-sm text-muted-foreground">{t(DESCRIPTION_KEYS[site.name] ?? site.description)}</p>
          </a>
        ))}
      </div>
      {sites.length === 0 && <p className="text-sm text-muted-foreground">{t('No catalog matches this search.')}</p>}
    </section>
  );
}
