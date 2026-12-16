import { describe, expect, it } from 'vitest';
import { extractEmbedUrl, gameEmbedUrl, gameHtmlUrl, normalizeDevices } from './game-links';

describe('game links and compatibility', () => {
  it('generates the FarlandGames html link using the game name', () => {
    expect(gameHtmlUrl('subway-surfers')).toBe('https://farlandgames.lovable.app/html/subway-surfers');
    expect(gameEmbedUrl('subway-surfers')).toBe('https://farlandgames.lovable.app/embed/subway-surfers');
  });
  it('extracts an external embed without accepting executable URLs', () => {
    expect(extractEmbedUrl('<iframe src="https://games.example/play?a=1&amp;b=2"></iframe>')).toBe('https://games.example/play?a=1&b=2');
    expect(extractEmbedUrl('<iframe src="javascript:alert(1)"></iframe>')).toBeNull();
    expect(extractEmbedUrl('not a URL')).toBeNull();
  });
  it('stores multiple compatible devices without duplicates', () => {
    expect(normalizeDevices(['Celular', 'PC', 'iPad', 'PC', 'unknown'])).toEqual(['Celular', 'PC', 'iPad']);
  });
});