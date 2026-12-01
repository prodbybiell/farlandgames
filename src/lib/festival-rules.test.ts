import { describe, expect, it } from 'vitest';
import { CHALLENGE_COUNT, CHALLENGE_ENTRY_COST, CHALLENGE_REWARD, RARITIES, effectivePackage, festivalIsActive, validPollOptions, trailerSource } from './festival-rules';
describe('festival rules', () => {
  it('offers five challenges', () => expect(CHALLENGE_COUNT).toBe(5));
  it('charges 15 Farcoins to enter', () => expect(CHALLENGE_ENTRY_COST).toBe(15));
  it('awards 25 Farcoins on approval', () => expect(CHALLENGE_REWARD).toBe(25));
  it('accepts ten poll options but rejects eleven', () => { expect(validPollOptions(Array.from({length:10},(_,i)=>String(i)))).toBe(true); expect(validPollOptions(Array.from({length:11},(_,i)=>String(i)))).toBe(false); });
  it('rejects duplicate options', () => expect(validPollOptions(['Sim',' sim '])).toBe(false));
  it('keeps normal prices outside festivals', () => expect(effectivePackage({coins:500,price_cents:99,festival_coins:750,festival_price_cents:89},false)).toEqual({coins:500,priceCents:99}));
  it('applies festival overrides independently', () => expect(effectivePackage({coins:500,price_cents:99,festival_coins:750,festival_price_cents:null},true)).toEqual({coins:750,priceCents:99}));
  it('ends access at the end timestamp', () => {const f={active:true,starts_at:'2026-12-01T00:00:00Z',ends_at:'2026-12-02T00:00:00Z'};expect(festivalIsActive(f,Date.parse(f.starts_at))).toBe(true);expect(festivalIsActive(f,Date.parse(f.ends_at))).toBe(false);});
  it('supports the six requested rarities', () => expect(Object.keys(RARITIES)).toEqual(['common','uncommon','rare','epic','legendary','ultra']));
  it('recognizes MP4 and YouTube trailers', () => {expect(trailerSource('https://example.com/game.mp4')?.kind).toBe('video');expect(trailerSource('https://youtu.be/dQw4w9WgXcQ')?.kind).toBe('embed');expect(trailerSource('javascript:alert(1)')).toBe(null);});
});
