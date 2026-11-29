import { describe, expect, it } from 'vitest';
import { waitsForPlay } from './game-presentation';

describe('optional play screen', () => {
  it('waits for Play when the admin enables it', () => {
    expect(waitsForPlay(true, 'game-a', null)).toBe(true);
    expect(waitsForPlay(true, 'game-a', 'game-a')).toBe(false);
  });
  it('starts directly when the admin disables Play', () => {
    expect(waitsForPlay(false, 'game-a', null)).toBe(false);
  });
  it('requires a new Play click after changing games', () => {
    expect(waitsForPlay(true, 'game-b', 'game-a')).toBe(true);
  });
});