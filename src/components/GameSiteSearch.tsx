import { ExternalLink, Search } from 'lucide-react';
import { filterGameSites } from '@/lib/game-sites';
import { Input } from '@/components/ui/input';

export function GameSiteSearch({ query, onQueryChange }: { query: string; onQueryChange: (value: string) => void }) {
  const sites = filterGameSites(query);

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div>
        <h2 className="text-xl font-bold">Procurar sites de jogos</h2>
        <p className="mt-1 text-sm text-muted-foreground">Pesquise catálogos externos por nome ou tipo de jogo. Antes de adicionar um jogo, confirme que o site permite incorporação.</p>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input aria-label="Pesquisar sites de jogos" placeholder="Ex.: puzzle, HTML5, multijogador…" className="pl-9" value={query} onChange={event => onQueryChange(event.target.value)} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {sites.map(site => (
          <a key={site.name} href={site.url} target="_blank" rel="noopener noreferrer" className="group rounded-xl border p-4 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">{site.name}</h3><ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" /></div>
            <p className="mt-1 text-sm text-muted-foreground">{site.description}</p>
          </a>
        ))}
      </div>
      {sites.length === 0 && <p className="text-sm text-muted-foreground">Nenhum catálogo corresponde a esta pesquisa.</p>}
    </section>
  );
}
