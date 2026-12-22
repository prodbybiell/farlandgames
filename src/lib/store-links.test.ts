import { describe, expect, it } from 'vitest';
import { normalizeStoreLink } from './store-links';
import { blankGameDetails, gameDetailsRow, gameDetailsFormFromRow } from './game-details';
describe('optional game store links', () => {
  it('keeps missing links empty so each button can stay hidden', () => { expect(normalizeStoreLink(' ', 'play')).toBe(''); expect(normalizeStoreLink('', 'apple')).toBe(''); });
  it('preserves both links through the shared forms', () => {
    const play_store_url = 'https://play.google.com/store/apps/details?id=com.farland.game';
    const app_store_url = 'https://apps.apple.com/us/app/game/id123456';
    const row = gameDetailsRow({ ...blankGameDetails, engine: 'Custom', play_store_url, app_store_url });
    expect(gameDetailsFormFromRow({ ...blankGameDetails, ...row }).play_store_url).toBe(play_store_url);
    expect(row.app_store_url).toBe(app_store_url);
  });
  it('rejects javascript, fake store hosts and links without app identity', () => {
    for (const link of ['javascript:alert(1)', 'https://play.google.com.evil.test/store/apps/details?id=x', 'https://play.google.com/store/apps/details', 'https://evil@play.google.com/store/apps/details?id=x']) expect(() => normalizeStoreLink(link,'play')).toThrow();
    expect(() => normalizeStoreLink('https://apps.apple.com/', 'apple')).toThrow();
  });
});
