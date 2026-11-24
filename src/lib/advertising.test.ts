import { describe, expect, it } from 'vitest';
import { AD_PLAN } from './advertising';

describe('discreet publisher advertising', () => {
  it('limits the catalog to one placement', () => { expect(AD_PLAN.home.maximum).toBe(1); });
  it('limits each game page to one placement outside the player', () => {
    expect(AD_PLAN.game.maximum).toBe(1);
    expect(AD_PLAN.game.location).toBe('after-description');
    expect(AD_PLAN.interruptPlayer).toBe(false);
  });
  it('does not permit popups', () => { expect(AD_PLAN.popups).toBe(false); });
  it('does not activate ads before publisher setup', () => { expect(AD_PLAN.active).toBe(false); });
});