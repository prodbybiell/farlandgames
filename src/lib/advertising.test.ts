import { describe, expect, it } from 'vitest';
import { AD_PLAN, adDestination } from './advertising';

describe('first-party advertising', () => {
  it('limits the catalog and game pages to one placement outside the player', () => {
    expect(AD_PLAN.home.maximum).toBe(1);
    expect(AD_PLAN.game.maximum).toBe(1);
    expect(AD_PLAN.game.location).toBe('after-description');
    expect(AD_PLAN.interruptPlayer).toBe(false);
    expect(AD_PLAN.popups).toBe(false);
  });

  it('prefers the indicated game over an external target', () => {
    expect(adDestination({ game: { slug: 'subway-surfers', title: 'Subway Surfers' }, target_url: 'https://example.com' })).toEqual({ kind: 'game', slug: 'subway-surfers' });
  });

  it('allows an external banner only with an http(s) destination', () => {
    expect(adDestination({ game: null, target_url: 'https://example.com/offer' })).toEqual({ kind: 'external', url: 'https://example.com/offer' });
    expect(adDestination({ game: null, target_url: 'javascript:alert(1)' })).toBeNull();
  });
});
