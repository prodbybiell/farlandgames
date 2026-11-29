import { describe, expect, it } from 'vitest';
import { keepIncreasing } from './game-activity';

describe('shared game activity', () => {
  it('never decreases playing or visits when an older response arrives', () => {
    expect(keepIncreasing({ playing: 600, visits: 1600, likes: 120, dislikes: 20 }, { playing: 599, visits: 1597, likes: 119, dislikes: 19 })).toEqual({ playing: 600, visits: 1600, likes: 120, dislikes: 20 });
  });
  it('shows increases from the shared source', () => {
    expect(keepIncreasing({ playing: 600, visits: 1600, likes: 120, dislikes: 20 }, { playing: 601, visits: 1603, likes: 121, dislikes: 21 })).toEqual({ playing: 601, visits: 1603, likes: 121, dislikes: 21 });
  });
});