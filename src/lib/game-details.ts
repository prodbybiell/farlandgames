import type { Json } from '@/integrations/supabase/types';
import { normalizeStoreLink } from './store-links';
import { CATEGORIES } from '@/lib/games';

export const GAME_ENGINES = ['Unity', 'Godot', 'Construct', 'Phaser', 'Cocos', 'Custom', 'Others'] as const;
export const GAME_ORIENTATIONS = ['both', 'landscape', 'portrait'] as const;
export const MAX_GAME_CATEGORIES = 10;

export type GameControl = { input: string; action: string };

export type GameDetailsForm = {
  orientation: string;
  update_version: string;
  play_store_url: string;
  app_store_url: string;
  categories: string[];
  engine: string;
  developer: string;
  publisher: string;
  release_year: string;
  multiplayer: boolean;
  mobile_support: boolean;
  difficulty: string;
  game_modes: string;
  how_to_play: string;
  controls: GameControl[];
  pro_tips: string;
};

export const blankGameDetails: GameDetailsForm = {
  orientation: 'both', update_version: '', play_store_url: '', app_store_url: '', categories: ['action'], engine: '', developer: '', publisher: '',
  release_year: '', multiplayer: false, mobile_support: false, difficulty: '', game_modes: '',
  how_to_play: '', controls: [], pro_tips: '',
};

type GameDetailsRecord = Omit<GameDetailsForm, 'release_year' | 'controls' | 'engine'> & {
  category: string;
  engine: string | null;
  release_year: number | null;
  controls: Json;
};

export function normalizeGameCategories(values: readonly string[]): string[] {
  const allowed = new Set(CATEGORIES);
  return [...new Set(values.filter((value) => allowed.has(value)))].slice(0, MAX_GAME_CATEGORIES);
}

export function gameDetailsFormFromRow(row: GameDetailsRecord): GameDetailsForm {
  const controls = Array.isArray(row.controls) ? row.controls.flatMap((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return [];
    const input = Reflect.get(entry, 'input');
    const action = Reflect.get(entry, 'action');
    return typeof input === 'string' && typeof action === 'string' ? [{ input, action }] : [];
  }) : [];
  return {
    orientation: GAME_ORIENTATIONS.includes(row.orientation as (typeof GAME_ORIENTATIONS)[number]) ? row.orientation : 'both',
    update_version: row.update_version,
    play_store_url: row.play_store_url,
    app_store_url: row.app_store_url,
    categories: normalizeGameCategories(row.categories.length ? row.categories : [row.category]),
    engine: row.engine ?? '',
    developer: row.developer,
    publisher: row.publisher,
    release_year: row.release_year === null ? '' : String(row.release_year),
    multiplayer: row.multiplayer,
    mobile_support: row.mobile_support,
    difficulty: row.difficulty,
    game_modes: row.game_modes,
    how_to_play: row.how_to_play,
    controls,
    pro_tips: row.pro_tips,
  };
}

export function gameDetailsRow(form: GameDetailsForm) {
  const categories = normalizeGameCategories(form.categories);
  if (!categories.length) throw new Error('Choose at least one category.');
  if (form.categories.length > MAX_GAME_CATEGORIES) throw new Error('Choose no more than 10 categories.');
  if (!GAME_ENGINES.includes(form.engine as (typeof GAME_ENGINES)[number])) throw new Error('Choose the game engine.');
  const releaseYear = form.release_year.trim() ? Number(form.release_year) : null;
  if (releaseYear !== null && (!Number.isInteger(releaseYear) || releaseYear < 1970 || releaseYear > 2100)) {
    throw new Error('Release year must be between 1970 and 2100.');
  }
  const controls = form.controls
    .map((control) => ({ input: control.input.trim(), action: control.action.trim() }))
    .filter((control) => control.input || control.action);
  return {
    category: categories[0] ?? 'action',
    categories,
    orientation: GAME_ORIENTATIONS.includes(form.orientation as (typeof GAME_ORIENTATIONS)[number]) ? form.orientation : 'both',
    update_version: form.update_version.trim(),
    play_store_url: normalizeStoreLink(form.play_store_url, 'play'),
    app_store_url: normalizeStoreLink(form.app_store_url, 'apple'),
    engine: form.engine,
    developer: form.developer.trim(),
    publisher: form.publisher.trim(),
    release_year: releaseYear,
    multiplayer: form.multiplayer,
    mobile_support: form.mobile_support,
    difficulty: form.difficulty.trim(),
    game_modes: form.game_modes.trim(),
    how_to_play: form.how_to_play.trim(),
    controls: controls as unknown as NonNullable<Json>,
    pro_tips: form.pro_tips.trim(),
  };
}
