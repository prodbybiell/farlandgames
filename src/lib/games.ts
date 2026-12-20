import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { EXTRA_CATEGORIES, EXTRA_CATEGORY_NAMES } from './category-list';

export type Game = Tables<"games">;
const CORE_CATEGORIES = ["action", "adventure", "puzzle", "racing", "sports", "shooting", "casual", "multiplayer", "io", "arcade", "strategy", "simulation", "platformer", "horror", "survival", "clicker", "board", "music"];
export const CATEGORIES: readonly string[] = [...CORE_CATEGORIES, ...EXTRA_CATEGORIES.map((category) => category.slug)];
export const catKey = (c: string) => EXTRA_CATEGORY_NAMES[c] ?? `cat_${c}`;
export const gameCategories = (game: Pick<Game, 'category' | 'categories'>) => game.categories.length ? game.categories : [game.category];

const LS = "fg-recent";
export const MAX_RECENT = 10;

export function addToRecentList(list: string[], id: string): string[] {
  return [id, ...list.filter((x) => x !== id)].slice(0, MAX_RECENT);
}

function localRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(LS) || "[]"); } catch { return []; }
}

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "game";

const PK = "fg-player-key";
function playerKey(): string {
  let k = localStorage.getItem(PK);
  if (!k) {
    k = crypto.randomUUID();
    localStorage.setItem(PK, k);
  }
  return k;
}

export async function recordPlay(gameId: string, userId: string | null) {
  localStorage.setItem(LS, JSON.stringify(addToRecentList(localRecent(), gameId)));
  await supabase.rpc("record_game_visit", { _game_id: gameId, _player_key: playerKey() });
  if (!userId) return;
  await supabase.from("recently_played").upsert({ user_id: userId, game_id: gameId, played_at: new Date().toISOString() });
  const { data } = await supabase.from("recently_played").select("game_id").eq("user_id", userId).order("played_at", { ascending: false });
  const extra = (data ?? []).slice(MAX_RECENT).map((r) => r.game_id);
  if (extra.length) await supabase.from("recently_played").delete().eq("user_id", userId).in("game_id", extra);
}

export async function fetchRecent(userId: string | null): Promise<Game[]> {
  let ids: string[];
  if (userId) {
    const { data } = await supabase.from("recently_played").select("game_id").eq("user_id", userId).order("played_at", { ascending: false }).limit(MAX_RECENT);
    ids = (data ?? []).map((r) => r.game_id);
  } else ids = localRecent();
  if (!ids.length) return [];
  const { data } = await supabase.from("games").select("*").in("id", ids).eq("published", true);
  const map = new Map((data ?? []).map((g) => [g.id, g]));
  return ids.map((id) => map.get(id)).filter(Boolean) as Game[];
}

export function randomGame<T>(games: readonly T[], random = Math.random): T | null {
  if (!games.length) return null;
  return games[Math.min(games.length - 1, Math.max(0, Math.floor(random() * games.length)))] ?? null;
}
