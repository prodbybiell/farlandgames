import { describe, expect, it } from 'vitest';
import { clampGameWindowPill, shouldSuppressWindowClose } from './game-window';

describe('game window pill', () => {
  it('keeps the draggable pill inside the viewport', () => {
    expect(clampGameWindowPill(-100, 800, 48)).toBe(32);
    expect(clampGameWindowPill(1000, 800, 48)).toBe(768);
    expect(clampGameWindowPill(400, 800, 48)).toBe(400);
  });

  it('does not treat a drag as a quick close click', () => {
    expect(shouldSuppressWindowClose(4)).toBe(false);
    expect(shouldSuppressWindowClose(6)).toBe(true);
    expect(shouldSuppressWindowClose(-6)).toBe(true);
  });
});
