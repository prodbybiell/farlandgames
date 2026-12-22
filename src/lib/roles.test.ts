import { describe, expect, it } from 'vitest';
import { BAN_DURATIONS, hasMinRole, isBanCurrentlyActive, validateUsername } from './roles';
import { computeHomeSections } from './favorites';
import { ILLUSTRATIVE_FARCOIN_PACKAGES } from './farcoin-packages';
import type { Game } from './games';

const makeGame = (id: string, overrides: Partial<Game> = {}): Game => ({
  id,
  title: `Game ${id}`,
  tab_title: null,
  slug: `game-${id}`,
  description: '',
  category: 'action',
  thumbnail_url: null,
  source_type: 'url',
  source_url: 'https://example.com',
  redirect_url: null,
  published: true,
  pending_update: false,
  created_by: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  plays: 0,
  player_count: 0,
  author_name: 'FarlandGames',
  is_paid: false,
  price: null,
  intro_background_url: null,
  preview_video_url: null,
  show_play_button: true,
  compatible_devices: [],
  orientation: 'both',
  update_version: '',
  play_store_url: '',
  app_store_url: '',
  categories: ['action'],
  engine: null,
  developer: '',
  publisher: '',
  release_year: null,
  multiplayer: false,
  mobile_support: false,
  difficulty: '',
  game_modes: '',
  how_to_play: '',
  controls: [],
  pro_tips: '',
  folder_path: null,
  folder_entry: null,
  ...overrides,
});

describe('username validation (2-50 chars)', () => {
  it('rejects shorter than 2 or longer than 50 characters and slashes', () => {
    expect(validateUsername('a').ok).toBe(false);
    expect(validateUsername('  a  ').ok).toBe(false);
    expect(validateUsername('x'.repeat(51)).ok).toBe(false);
    expect(validateUsername('bad/name').ok).toBe(false);
    expect(validateUsername('ab')).toEqual({ ok: true, value: 'ab' });
    expect(validateUsername('x'.repeat(50)).ok).toBe(true);
  });
});

describe('role hierarchy & ban durations', () => {
  it('enforces owner > admin > mod > user', () => {
    expect(hasMinRole('user', 'mod')).toBe(false);
    expect(hasMinRole('mod', 'mod')).toBe(true);
    expect(hasMinRole('mod', 'admin')).toBe(false);
    expect(hasMinRole('admin', 'admin')).toBe(true);
    expect(hasMinRole('admin', 'owner')).toBe(false);
    expect(hasMinRole('owner', 'owner')).toBe(true);
    expect(hasMinRole('owner', 'admin')).toBe(true);
  });

  it('supports all 7 requested ban durations and automatic expiration', () => {
    expect(BAN_DURATIONS.map((d) => d.key)).toEqual(['1h', '24h', '3d', '7d', '14d', '30d', 'permanent']);
    const now = Date.parse('2026-11-28T16:00:00Z');
    expect(isBanCurrentlyActive({ revoked_at: null, expires_at: null }, now)).toBe(true);
    expect(isBanCurrentlyActive({ revoked_at: null, expires_at: '2026-11-28T17:00:00Z' }, now)).toBe(true);
    expect(isBanCurrentlyActive({ revoked_at: null, expires_at: '2026-11-28T15:59:59Z' }, now)).toBe(false);
    expect(isBanCurrentlyActive({ revoked_at: '2026-11-28T15:00:00Z', expires_at: null }, now)).toBe(false);
  });
});

describe('Farcoins illustrative packages', () => {
  it('matches the 4 illustrative EUR packages', () => {
    expect(ILLUSTRATIVE_FARCOIN_PACKAGES.map((p) => [p.coins, p.priceEur, p.bonusLabel ?? null])).toEqual([
      [500, 0.99, null],
      [1200, 1.99, '+20% extra'],
      [3500, 4.99, '+40% extra'],
      [8000, 9.99, '+60% extra'],
    ]);
  });
});

describe('home sections & favorites', () => {
  it('computes favorites, popular, topRated, and category-based recommendations', () => {
    const g1 = makeGame('1', { category: 'racing', plays: 100, player_count: 50 });
    const g2 = makeGame('2', { category: 'puzzle', plays: 500, player_count: 200 });
    const g3 = makeGame('3', { category: 'racing', plays: 20, player_count: 10 });
    const sections = computeHomeSections([g1, g2, g3], [g1], ['1'], { '1': 15, '2': 2, '3': 0 });
    expect(sections.favorites.map((g) => g.id)).toEqual(['1']);
    expect(sections.popular[0]?.id).toBe('2');
    expect(sections.topRated[0]?.id).toBe('1');
    expect(sections.recommended[0]?.id).toBe('3');
  });
});