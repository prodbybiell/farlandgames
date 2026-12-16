export type GameSite = {
  name: string;
  url: string;
  description: string;
  tags: readonly string[];
};

export const GAME_SITES: readonly GameSite[] = [
  { name: 'Poki', url: 'https://poki.com/', description: 'Catálogo de jogos casuais, ação, corrida e quebra-cabeças.', tags: ['casual', 'ação', 'corrida', 'puzzle'] },
  { name: 'CrazyGames', url: 'https://www.crazygames.com/', description: 'Jogos de navegador por categoria, incluindo multijogador e desporto.', tags: ['multiplayer', 'ação', 'desporto'] },
  { name: 'itch.io HTML5', url: 'https://itch.io/games/html5', description: 'Jogos independentes que correm no navegador.', tags: ['indie', 'html5', 'aventura'] },
  { name: 'GameMonetize', url: 'https://gamemonetize.com/', description: 'Catálogo para editores; confirme a licença e o embed de cada jogo.', tags: ['editor', 'html5', 'embed'] },
  { name: 'GameDistribution', url: 'https://gamedistribution.com/games', description: 'Catálogo para portais; consulte as condições de distribuição.', tags: ['editor', 'catálogo', 'embed'] },
] as const;

export function filterGameSites(query: string, sites: readonly GameSite[] = GAME_SITES): GameSite[] {
  const term = query.trim().toLocaleLowerCase('pt');
  if (!term) return [...sites];
  return sites.filter(site => [site.name, site.description, ...site.tags].join(' ').toLocaleLowerCase('pt').includes(term));
}
