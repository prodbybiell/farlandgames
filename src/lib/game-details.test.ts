import { describe, expect, it } from 'vitest';
import { blankGameDetails, gameDetailsFormFromRow, gameDetailsRow, normalizeGameCategories } from './game-details';
import { normalizeFolderPaths } from './game-folder';

describe('shared game details', () => {
  it('requires an engine and at least one valid category', () => {
    expect(() => gameDetailsRow({ ...blankGameDetails, categories: [] })).toThrow('at least one');
    expect(() => gameDetailsRow({ ...blankGameDetails, engine: '' })).toThrow('engine');
  });

  it('keeps up to ten unique known categories and uses the first as the legacy category', () => {
    expect(normalizeGameCategories(['action', 'action', 'zombie', 'unknown'])).toEqual(['action', 'zombie']);
    const row = gameDetailsRow({ ...blankGameDetails, engine: 'Unity', categories: ['zombie', 'action'] });
    expect(row.category).toBe('zombie');
    expect(row.categories).toEqual(['zombie', 'action']);
  });

  it('round-trips controls and optional release year', () => {
    const row = gameDetailsRow({ ...blankGameDetails, engine: 'Godot', release_year: '2026', controls: [{ input: ' W ', action: ' Jump ' }] });
    expect(row.release_year).toBe(2026);
    expect(gameDetailsFormFromRow({ ...blankGameDetails, ...row, engine: 'Godot', categories: ['action'] }).controls).toEqual([{ input: 'W', action: 'Jump' }]);
  });

  it('keeps the update version in both shared forms', () => {
    const row = gameDetailsRow({ ...blankGameDetails, engine: 'Godot', update_version: ' 0.0.1 ' });
    expect(row.update_version).toBe('0.0.1');
    expect(gameDetailsFormFromRow({ ...blankGameDetails, ...row }).update_version).toBe('0.0.1');
  });
});

describe('game folders', () => {
  it('removes the selected root folder and finds the root index.html', () => {
    expect(normalizeFolderPaths(['my-game/index.html', 'my-game/Build/game.wasm'])).toEqual({ paths: ['index.html', 'Build/game.wasm'], entry: 'index.html' });
  });

  it('rejects folders without an entry file and traversal paths', () => {
    expect(() => normalizeFolderPaths(['game/build.txt'])).toThrow('index.html');
    expect(() => normalizeFolderPaths(['game/index.html', 'game/../secret'])).toThrow('index.html');
  });
});
