import { describe, expect, it } from 'vitest';
import { CONTACT_EMAIL, illustrativeCounts } from './submissions';

describe('portal activity', () => {
  it('uses elevated random illustrative totals separately from real games', () => {
    expect(illustrativeCounts(() => 0)).toEqual({ players: 500, visits: 800 });
    expect(illustrativeCounts(() => 0.5)).toEqual({ players: 750, visits: 1400 });
  });
  it('uses the requested contact address', () => {
    expect(CONTACT_EMAIL).toBe('bxelseven@gmail.com');
  });
});