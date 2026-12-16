import { describe, expect, it } from 'vitest';
import { filterGameSites, GAME_SITES } from './game-sites';

describe('game site directory search', () => {
  it('shows all catalogs for an empty search', () => {
    expect(filterGameSites('')).toHaveLength(GAME_SITES.length);
  });

  it('finds sites by name, description or category without case sensitivity', () => {
    expect(filterGameSites('POKI').map(site => site.name)).toEqual(['Poki']);
    expect(filterGameSites('independentes').map(site => site.name)).toEqual(['itch.io HTML5']);
    expect(filterGameSites('multiplayer').map(site => site.name)).toEqual(['CrazyGames']);
  });
});
