import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { AdminCaller } from "./admin-ai-context.server";
import { CATEGORIES, slugify } from "@/lib/games";
import { LANGS, TEXT_KEYS } from "@/lib/i18n";
import { visibilityFields } from "@/lib/community";
import { validPollOptions } from "@/lib/festival-rules";

export type ToolExecResult = { ok: boolean; mutated: boolean; label: string; summary: string; data?: unknown };
type Args = Record<string, unknown>;
type AppRole = Database["public"]["Enums"]["app_role"];

const fn = (name: string, description: string, properties: Record<string, unknown>, required: string[] = []) => ({
  type: "function" as const,
  name,
  description,
  strict: false,
  parameters: { type: "object", properties, required },
});

export const ADMIN_AI_TOOLS = [
  fn("upsert_game", "Create a new game or update an existing game in the catalog (by id or slug). Supports uploaded image/HTML/MP4 URLs.", {
    id: { type: "string" }, slug: { type: "string" }, title: { type: "string" }, author_name: { type: "string" },
    description: { type: "string" }, category: { type: "string", enum: [...CATEGORIES] },
    source_type: { type: "string", enum: ["url", "html"] }, source_url: { type: "string" },
    redirect_url: { type: ["string", "null"] }, thumbnail_url: { type: ["string", "null"] },
    intro_background_url: { type: ["string", "null"] }, preview_video_url: { type: ["string", "null"] },
    show_play_button: { type: "boolean" }, visibility: { type: "string", enum: ["now", "next", "hidden"] },
    is_paid: { type: "boolean" }, price: { type: ["number", "null"] },
  }),
  fn("delete_game", "Delete a game by id or slug.", { id: { type: "string" }, slug: { type: "string" } }),
  fn("manage_news", "Create, update, or delete a site_news announcement.", {
    op: { type: "string", enum: ["create", "update", "delete"] }, id: { type: "string" },
    title: { type: "string" }, body: { type: "string" }, visibility: { type: "string", enum: ["now", "next", "hidden"] },
  }, ["op"]),
  fn("manage_daily_task", "Create, update, or delete a daily_tasks item.", {
    op: { type: "string", enum: ["create",
