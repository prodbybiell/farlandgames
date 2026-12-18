import { describe, expect, it } from 'vitest';
import { canChooseGameSlug, nextVote, parseInventory } from './social';
describe('requested social rules', () => {
  it('only Owners can choose game links', () => {
    expect(canChooseGameSlug('owner')).toBe(true);
    for (const role of ['admin', 'content_creator', 'mod', 'user']) expect(canChooseGameSlug(role)).toBe(false);
  });
  it('unlikes an already liked game and switches to dislike', () => {
    expect(nextVote(1, 1)).toBe(0);
    expect(nextVote(1, -1)).toBe(-1);
    expect(nextVote(-1, 1)).toBe(1);
    expect(nextVote(-1, -1)).toBe(0);
  });
  it('keeps games and banners in the correct trade inventory', () => {
    expect(parseInventory({ user_id: 'p', username: 'Player', games: [{ id: 'g', title: 'Game' }], banners: [{ id: 'b', name: 'Banner' }] })).toEqual({ user_id: 'p', username: 'Player', games: [{ id: 'g', title: 'Game' }], banners: [{ id: 'b', name: 'Banner', quantity: 1 }] });
    expect(() => parseInventory(null)).toThrow();
  });
});