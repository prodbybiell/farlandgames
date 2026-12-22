import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { AdminCaller } from "./admin-ai-context.server";
import { CATEGORIES, slugify } from "@/lib/games";
import { LANGS, TEXT_KEYS } from "@/lib/i18n";
import { visibilityFields } from "@/lib/community";
import { prepareAiExperience } from './ai-experience';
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
  fn("create_html_experience", "Generate a self-contained HTML game or standalone screen. Supply all HTML/CSS/JavaScript inline, without external services or libraries. Saves a hidden draft for admin review; does not modify the site's source code.", {
    title: { type: "string" }, description: { type: "string" }, html: { type: "string", description: "Complete HTML document, at most 200 KB" },
    category: { type: "string", enum: [...CATEGORIES] },
  }, ["title", "html"]),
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
    op: { type: "string", enum: ["create", "update", "delete"] }, id: { type: "string" },
    title: { type: "string" }, description: { type: "string" }, game_id: { type: "string" },
    task_date: { type: "string", description: "YYYY-MM-DD (UTC)" }, reward_coins: { type: "integer" },
    min_seconds: { type: "integer" }, pending_update: { type: "boolean" },
  }, ["op"]),
  fn("manage_site_text", "Set or reset a site_texts override for a translation key and language.", {
    op: { type: "string", enum: ["set", "reset"] }, text_key: { type: "string" },
    lang: { type: "string", enum: Object.keys(LANGS) }, content: { type: "string" },
  }, ["op", "text_key", "lang"]),
  fn("manage_background", "Create (using uploaded site-backgrounds image_path), update, or delete a site background.", {
    op: { type: "string", enum: ["create", "update", "delete"] }, id: { type: "string" },
    name: { type: "string" }, image_path: { type: "string" }, published: { type: "boolean" }, admin_only: { type: "boolean" },
  }, ["op"]),
  fn("publish_queued_update", "Publish all queued items waiting for the next update (games, news, tasks).", {}),
  fn("manage_festival", "Update festivals, challenges (slots 1-5), farcoin packages, or festival polls.", {
    op: { type: "string", enum: ["set_festival", "update_challenge", "update_package", "upsert_poll", "delete_poll"] },
    id: { type: "string" }, name: { type: "string" }, active: { type: "boolean" }, starts_at: { type: "string" }, ends_at: { type: "string" },
    slot: { type: "integer" }, title: { type: "string" }, description: { type: "string" }, game_id: { type: ["string", "null"] },
    coins: { type: "integer" }, price_cents: { type: "integer" }, festival_coins: { type: ["integer", "null"] }, festival_price_cents: { type: ["integer", "null"] },
    published: { type: "boolean" }, options: { type: "array", items: { type: "string" } },
  }, ["op"]),
  fn("manage_rewards", "Manage creators, reward codes, achievements, challenge reviews, and game submission reviews.", {
    op: { type: "string", enum: ["upsert_creator", "upsert_code", "upsert_achievement", "delete_achievement", "review_challenge", "review_submission"] },
    id: { type: "string" }, name: { type: "string" }, code: { type: "string" }, published: { type: "boolean" },
    coins: { type: "integer" }, game_id: { type: ["string", "null"] }, max_uses: { type: "integer" }, active: { type: "boolean" }, expires_at: { type: ["string", "null"] },
    title: { type: "string" }, description: { type: "string" }, rarity: { type: "string" }, action: { type: "string" }, target_count: { type: "integer" },
    approve: { type: "boolean" },
  }, ["op"]),
  fn("manage_users_chat", "Manage user Farcoins, search users, post/edit/delete chat messages, ban/unban users, or (Owner only) update roles/styles.", {
    op: { type: "string", enum: ["search_users", "get_farcoins", "adjust_farcoins", "send_chat", "edit_chat", "delete_chat", "ban_user", "unban_user", "set_role", "update_role_style"] },
    search: { type: "string" }, email: { type: "string" }, amount: { type: "integer" }, set_exact: { type: "boolean" },
    message_id: { type: "string" }, body: { type: "string" }, game_id: { type: ["string", "null"] },
    target_user_id: { type: "string" }, duration_key: { type: "string" }, reason: { type: "string" }, ban_id: { type: "string" },
    role: { type: "string", enum: ["user", "mod", "admin", "owner"] }, label: { type: "string" }, color: { type: "string" }, badge_bg: { type: "string" },
  }, ["op"]),
  fn("read_site_data", "Read fresh rows from any allowed site table (games, achievements, site_texts, site_text_keys, site_news, daily_tasks, site_backgrounds, chat_messages, support_messages, profiles, moderation_logs, etc.). Optionally filter by id or search text.", {
    table: { type: "string" }, limit: { type: "integer" }, id: { type: "string" }, search: { type: "string" },
  }, ["table"]),
];

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

export async function executeAdminTool(
  supabase: SupabaseClient<Database>,
  caller: AdminCaller,
  name: string,
  args: Args,
): Promise<ToolExecResult> {
  try {
    if (name === "create_html_experience") {
      if (!await supabase.rpc('has_role', { _user_id: caller.userId, _role: 'admin' }).then(result => result.data === true)) throw new Error('Apenas administradores podem criar experiências.');
      const title = str(args['title']).slice(0, 120);
      if (!title) throw new Error('Informe o título.');
      const html = prepareAiExperience(str(args['html']));
      const path = `html/ai-${crypto.randomUUID()}.html`;
      const upload = await supabase.storage.from('game-assets').upload(path, new Blob([html], { type: 'text/html' }), { contentType: 'text/html' });
      if (upload.error) throw upload.error;
      try {
        const signed = await supabase.storage.from('game-assets').createSignedUrl(path, 60*60*24*365*10);
        if (signed.error) throw signed.error;
        const category = CATEGORIES.includes(str(args['category'])) ? str(args['category']) : 'action';
        const { data, error } = await supabase.from('games').insert({
          title, description: str(args['description']).slice(0,6000), slug: `${slugify(title)}-${crypto.randomUUID().slice(0,8)}`,
          source_type: 'html', source_url: signed.data.signedUrl, category, categories: [category], engine: 'Custom',
          created_by: caller.userId, author_name: 'FarlandGames', published: false, pending_update: false,
        }).select('id,slug,title').single();
        if (error) throw error;
        return { ok: true, mutated: true, label: 'Experiência criada como rascunho', summary: `${data.title}: revise no catálogo Admin antes de publicar.`, data };
      } catch (error) { await supabase.storage.from('game-assets').remove([path]); throw error; }
    }
    if (name === "upsert_game") {
      const existingId = str(args["id"]);
      const existingSlug = str(args["slug"]);
      let targetId = existingId;
      if (!targetId && existingSlug) {
        const { data } = await supabase.from("games").select("id").eq("slug", existingSlug).maybeSingle();
        if (data?.id) targetId = data.id;
      }
      const vis = args["visibility"] === "now" || args["visibility"] === "next" || args["visibility"] === "hidden" ? visibilityFields(args["visibility"]) : undefined;
      const patch: Record<string, unknown> = {
        ...(str(args["title"]) ? { title: str(args["title"]) } : {}),
        ...(str(args["author_name"]) ? { author_name: str(args["author_name"]) } : {}),
        ...(typeof args["description"] === "string" ? { description: args["description"] } : {}),
        ...(str(args["category"]) ? { category: str(args["category"]) } : {}),
        ...(str(args["source_type"]) ? { source_type: str(args["source_type"]) } : {}),
        ...(str(args["source_url"]) ? { source_url: str(args["source_url"]) } : {}),
        ...(args["redirect_url"] !== undefined ? { redirect_url: args["redirect_url"] || null } : {}),
        ...(args["thumbnail_url"] !== undefined ? { thumbnail_url: args["thumbnail_url"] || null } : {}),
        ...(args["intro_background_url"] !== undefined ? { intro_background_url: args["intro_background_url"] || null } : {}),
        ...(args["preview_video_url"] !== undefined ? { preview_video_url: args["preview_video_url"] || null } : {}),
        ...(typeof args["show_play_button"] === "boolean" ? { show_play_button: args["show_play_button"] } : {}),
        ...(typeof args["is_paid"] === "boolean" ? { is_paid: args["is_paid"] } : {}),
        ...(args["price"] !== undefined ? { price: args["price"] === null ? null : Number(args["price"]) } : {}),
        ...(vis ?? {}),
      };
      if (targetId) {
        const { data, error } = await supabase.from("games").update({ ...patch, updated_at: new Date().toISOString() } as Database["public"]["Tables"]["games"]["Update"]).eq("id", targetId).select("id,slug,title").single();
        if (error) throw error;
        return { ok: true, mutated: true, label: "Jogo atualizado", summary: `${data.title} (${data.slug})`, data };
      }
      const title = str(args["title"]);
      const sourceUrl = str(args["source_url"]);
      if (!title || !sourceUrl) return { ok: false, mutated: false, label: "Criar jogo", summary: "Título e source_url são obrigatórios." };
      const row: Database["public"]["Tables"]["games"]["Insert"] = {
        title,
        slug: slugify(existingSlug || title),
        author_name: str(args["author_name"]) || "FarlandGames",
        description: typeof args["description"] === "string" ? args["description"] : "",
        category: CATEGORIES.includes(str(args["category"]) as (typeof CATEGORIES)[number]) ? str(args["category"]) : "action",
        source_type: args["source_type"] === "html" ? "html" : "url",
        source_url: sourceUrl,
        redirect_url: typeof args["redirect_url"] === "string" && args["redirect_url"] ? args["redirect_url"] : null,
        thumbnail_url: typeof args["thumbnail_url"] === "string" && args["thumbnail_url"] ? args["thumbnail_url"] : null,
        intro_background_url: typeof args["intro_background_url"] === "string" && args["intro_background_url"] ? args["intro_background_url"] : null,
        preview_video_url: typeof args["preview_video_url"] === "string" && args["preview_video_url"] ? args["preview_video_url"] : null,
        show_play_button: typeof args["show_play_button"] === "boolean" ? args["show_play_button"] : true,
        is_paid: typeof args["is_paid"] === "boolean" ? args["is_paid"] : false,
        price: args["is_paid"] && num(args["price"]) !== undefined ? num(args["price"])! : null,
        published: vis ? vis.published : true,
        pending_update: vis ? vis.pending_update : false,
      };
      let res = await supabase.from("games").insert(row).select("id,slug,title").single();
      if (res.error?.code === "23505") {
        res = await supabase.from("games").insert({ ...row, slug: `${row.slug}-${Date.now().toString(36)}` }).select("id,slug,title").single();
      }
      if (res.error) throw res.error;
      return { ok: true, mutated: true, label: "Jogo criado", summary: `${res.data.title} (${res.data.slug})`, data: res.data };
    }

    if (name === "delete_game") {
      const id = str(args["id"]);
      const slug = str(args["slug"]);
      if (!id && !slug) return { ok: false, mutated: false, label: "Excluir jogo", summary: "Informe id ou slug." };
      const q = id ? supabase.from("games").delete().eq("id", id) : supabase.from("games").delete().eq("slug", slug);
      const { error } = await q;
      if (error) throw error;
      return { ok: true, mutated: true, label: "Jogo excluído", summary: id || slug };
    }

    if (name === "manage_news") {
      const op = str(args["op"]);
      const vis = args["visibility"] === "now" || args["visibility"] === "next" || args["visibility"] === "hidden" ? visibilityFields(args["visibility"]) : { published: true, pending_update: false };
      if (op === "delete") {
        const { error } = await supabase.from("site_news").delete().eq("id", str(args["id"]));
        if (error) throw error;
        return { ok: true, mutated: true, label: "Novidade excluída", summary: str(args["id"]) };
      }
      if (op === "update") {
        const upd: Database["public"]["Tables"]["site_news"]["Update"] = {
          ...(str(args["title"]) ? { title: str(args["title"]) } : {}),
          ...(typeof args["body"] === "string" ? { body: args["body"] } : {}),
          ...(args["visibility"] ? vis : {}),
        };
        const { error } = await supabase.from("site_news").update(upd).eq("id", str(args["id"]));
        if (error) throw error;
        return { ok: true, mutated: true, label: "Novidade atualizada", summary: str(args["title"]) || str(args["id"]) };
      }
      const { data, error } = await supabase.from("site_news").insert({ title: str(args["title"]), body: String(args["body"] ?? ""), ...vis }).select("id,title").single();
      if (error) throw error;
      return { ok: true, mutated: true, label: "Novidade criada", summary: data.title, data };
    }

    if (name === "manage_daily_task") {
      const op = str(args["op"]);
      if (op === "delete") {
        const { error } = await supabase.from("daily_tasks").delete().eq("id", str(args["id"]));
        if (error) throw error;
        return { ok: true, mutated: true, label: "Tarefa excluída", summary: str(args["id"]) };
      }
      if (op === "update") {
        const upd: Database["public"]["Tables"]["daily_tasks"]["Update"] = {
          ...(str(args["title"]) ? { title: str(args["title"]) } : {}),
          ...(typeof args["description"] === "string" ? { description: args["description"] } : {}),
          ...(str(args["game_id"]) ? { game_id: str(args["game_id"]) } : {}),
          ...(str(args["task_date"]) ? { task_date: str(args["task_date"]) } : {}),
          ...(num(args["reward_coins"]) !== undefined ? { reward_coins: Math.max(0, Math.round(num(args["reward_coins"])!)) } : {}),
          ...(num(args["min_seconds"]) !== undefined ? { min_seconds: Math.max(0, Math.round(num(args["min_seconds"])!)) } : {}),
          ...(typeof args["pending_update"] === "boolean" ? { pending_update: args["pending_update"] } : {}),
        };
        const { error } = await supabase.from("daily_tasks").update(upd).eq("id", str(args["id"]));
        if (error) throw error;
        return { ok: true, mutated: true, label: "Tarefa atualizada", summary: str(args["title"]) || str(args["id"]) };
      }
      const { data, error } = await supabase.from("daily_tasks").insert({
        title: str(args["title"]),
        description: String(args["description"] ?? ""),
        game_id: str(args["game_id"]),
        task_date: str(args["task_date"]) || new Date().toISOString().slice(0, 10),
        reward_coins: Math.max(0, Math.round(num(args["reward_coins"]) ?? 10)),
        min_seconds: Math.max(0, Math.round(num(args["min_seconds"]) ?? 30)),
        pending_update: Boolean(args["pending_update"]),
      }).select("id,title").single();
      if (error) throw error;
      return { ok: true, mutated: true, label: "Tarefa criada", summary: data.title, data };
    }

    if (name === "manage_site_text") {
      const key = str(args["text_key"]);
      const lang = str(args["lang"]);
      if (!TEXT_KEYS.includes(key as (typeof TEXT_KEYS)[number])) return { ok: false, mutated: false, label: "Texto do site", summary: `Chave inválida: ${key}` };
      if (!(lang in LANGS)) return { ok: false, mutated: false, label: "Texto do site", summary: `Idioma inválido: ${lang}` };
      if (str(args["op"]) === "reset") {
        const { error } = await supabase.from("site_texts").delete().eq("text_key", key).eq("lang", lang);
        if (error) throw error;
        return { ok: true, mutated: true, label: "Texto restaurado", summary: `${key} (${lang})` };
      }
      const content = str(args["content"]).slice(0, 2000);
      const { error } = await supabase.from("site_texts").upsert({ text_key: key, lang, content });
      if (error) throw error;
      return { ok: true, mutated: true, label: "Texto atualizado", summary: `${key} (${lang})` };
    }

    if (name === "manage_background") {
      const op = str(args["op"]);
      if (op === "delete") {
        const { data: row } = await supabase.from("site_backgrounds").select("image_path,name").eq("id", str(args["id"])).maybeSingle();
        const { error } = await supabase.from("site_backgrounds").delete().eq("id", str(args["id"]));
        if (error) throw error;
        if (row?.image_path) await supabase.storage.from("site-backgrounds").remove([row.image_path]);
        return { ok: true, mutated: true, label: "Fundo excluído", summary: row?.name || str(args["id"]) };
      }
      if (op === "update") {
        const upd: Database["public"]["Tables"]["site_backgrounds"]["Update"] = {
          ...(str(args["name"]) ? { name: str(args["name"]) } : {}),
          ...(typeof args["published"] === "boolean" ? { published: args["published"] } : {}),
          ...(typeof args["admin_only"] === "boolean" ? { admin_only: args["admin_only"] } : {}),
        };
        const { error } = await supabase.from("site_backgrounds").update(upd).eq("id", str(args["id"]));
        if (error) throw error;
        return { ok: true, mutated: true, label: "Fundo atualizado", summary: str(args["name"]) || str(args["id"]) };
      }
      const { data, error } = await supabase.from("site_backgrounds").insert({
        name: str(args["name"]) || "Novo fundo",
        image_path: str(args["image_path"]),
        published: typeof args["published"] === "boolean" ? args["published"] : true,
        admin_only: Boolean(args["admin_only"]),
      }).select("id,name").single();
      if (error) throw error;
      return { ok: true, mutated: true, label: "Fundo publicado", summary: data.name, data };
    }

    if (name === "publish_queued_update") {
      const { data, error } = await supabase.rpc("publish_pending_update");
      if (error) throw error;
      return { ok: true, mutated: true, label: "Atualização publicada", summary: `${data ?? 0} itens publicados`, data };
    }

    if (name === "manage_festival") return await execFestival(supabase, args);
    if (name === "manage_rewards") return await execRewards(supabase, args);
    if (name === "manage_users_chat") return await execUsersChat(supabase, caller, args);
    if (name === "read_site_data") return await execReadTable(supabase, args);

    return { ok: false, mutated: false, label: name, summary: "Ferramenta desconhecida." };
  } catch (err) {
    const msg = err instanceof Error ? err.message : (err as { message?: string })?.message ?? "Erro ao executar ação.";
    return { ok: false, mutated: false, label: name, summary: msg };
  }
}

async function execFestival(supabase: SupabaseClient<Database>, args: Args): Promise<ToolExecResult> {
  const op = str(args["op"]);
  if (op === "set_festival") {
    const id = str(args["id"]);
    const upd: Database["public"]["Tables"]["festivals"]["Update"] = {
      ...(str(args["name"]) ? { name: str(args["name"]) } : {}),
      ...(typeof args["active"] === "boolean" ? { active: args["active"] } : {}),
      ...(str(args["starts_at"]) ? { starts_at: str(args["starts_at"]) } : {}),
      ...(str(args["ends_at"]) ? { ends_at: str(args["ends_at"]) } : {}),
      ...(args["active"] === true ? { activation_id: crypto.randomUUID() } : {}),
    };
    const { error } = await supabase.from("festivals").update(upd).eq("id", id);
    if (error) throw error;
    return { ok: true, mutated: true, label: "Festa atualizada", summary: id };
  }
  if (op === "update_challenge") {
    const upd: Database["public"]["Tables"]["festival_challenges"]["Update"] = {
      ...(str(args["title"]) ? { title: str(args["title"]) } : {}),
      ...(typeof args["description"] === "string" ? { description: args["description"] } : {}),
      ...(args["game_id"] !== undefined ? { game_id: args["game_id"] ? str(args["game_id"]) : null } : {}),
    };
    const q = str(args["id"])
      ? supabase.from("festival_challenges").update(upd).eq("id", str(args["id"]))
      : supabase.from("festival_challenges").update(upd).eq("slot", Math.round(num(args["slot"]) ?? 1));
    const { error } = await q;
    if (error) throw error;
    return { ok: true, mutated: true, label: "Desafio atualizado", summary: str(args["title"]) || `Slot ${args["slot"]}` };
  }
  if (op === "update_package") {
    const upd: Database["public"]["Tables"]["farcoin_packages"]["Update"] = {
      ...(num(args["coins"]) !== undefined ? { coins: Math.round(num(args["coins"])!) } : {}),
      ...(num(args["price_cents"]) !== undefined ? { price_cents: Math.round(num(args["price_cents"])!) } : {}),
      ...(args["festival_coins"] !== undefined ? { festival_coins: args["festival_coins"] === null ? null : Math.round(Number(args["festival_coins"])) } : {}),
      ...(args["festival_price_cents"] !== undefined ? { festival_price_cents: args["festival_price_cents"] === null ? null : Math.round(Number(args["festival_price_cents"])) } : {}),
      ...(typeof args["published"] === "boolean" ? { published: args["published"] } : {}),
    };
    const { error } = await supabase.from("farcoin_packages").update(upd).eq("id", str(args["id"]));
    if (error) throw error;
    return { ok: true, mutated: true, label: "Pacote atualizado", summary: str(args["id"]) };
  }
  if (op === "delete_poll") {
    const { error } = await supabase.from("festival_polls").delete().eq("id", str(args["id"]));
    if (error) throw error;
    return { ok: true, mutated: true, label: "Votação excluída", summary: str(args["id"]) };
  }
  const options = Array.isArray(args["options"]) ? args["options"].map((o) => String(o).trim()).filter(Boolean) : [];
  if (options.length && !validPollOptions(options)) {
    return { ok: false, mutated: false, label: "Votação", summary: "Use entre 2 e 10 opções únicas." };
  }
  if (str(args["id"])) {
    const upd: Database["public"]["Tables"]["festival_polls"]["Update"] = {
      ...(str(args["title"]) ? { title: str(args["title"]) } : {}),
      ...(options.length ? { options } : {}),
      ...(typeof args["published"] === "boolean" ? { published: args["published"] } : {}),
    };
    const { error } = await supabase.from("festival_polls").update(upd).eq("id", str(args["id"]));
    if (error) throw error;
    return { ok: true, mutated: true, label: "Votação atualizada", summary: str(args["title"]) || str(args["id"]) };
  }
  const { data, error } = await supabase.from("festival_polls").insert({ title: str(args["title"]), options, published: args["published"] !== false }).select("id,title").single();
  if (error) throw error;
  return { ok: true, mutated: true, label: "Votação criada", summary: data.title, data };
}

async function execRewards(supabase: SupabaseClient<Database>, args: Args): Promise<ToolExecResult> {
  const op = str(args["op"]);
  if (op === "upsert_creator") {
    const row = { name: str(args["name"]), code: str(args["code"]), published: args["published"] !== false };
    const { error } = str(args["id"]) ? await supabase.from("content_creators").update(row).eq("id", str(args["id"])) : await supabase.from("content_creators").insert(row);
    if (error) throw error;
    return { ok: true, mutated: true, label: "Criador salvo", summary: `${row.name} (${row.code})` };
  }
  if (op === "upsert_code") {
    const row = {
      code: str(args["code"]).toUpperCase(),
      coins: Math.max(0, Math.round(num(args["coins"]) ?? 0)),
      game_id: typeof args["game_id"] === "string" && args["game_id"] ? args["game_id"] : null,
      max_uses: Math.max(1, Math.round(num(args["max_uses"]) ?? 100)),
      active: args["active"] !== false,
      expires_at: typeof args["expires_at"] === "string" && args["expires_at"] ? args["expires_at"] : null,
    };
    const { error } = str(args["id"]) ? await supabase.from("reward_codes").update(row).eq("id", str(args["id"])) : await supabase.from("reward_codes").insert(row);
    if (error) throw error;
    return { ok: true, mutated: true, label: "Código salvo", summary: row.code };
  }
  if (op === "delete_achievement") {
    const { error } = await supabase.from("achievements").delete().eq("id", str(args["id"]));
    if (error) throw error;
    return { ok: true, mutated: true, label: "Conquista excluída", summary: str(args["id"]) };
  }
  if (op === "upsert_achievement") {
    const row: Record<string, unknown> = {
      title: str(args["title"]),
      description: String(args["description"] ?? ""),
      rarity: str(args["rarity"]) || "common",
      action: str(args["action"]) || "first_task",
      published: args["published"] !== false,
      ...(num(args["target_count"]) !== undefined ? { target_count: Math.max(1, Math.round(num(args["target_count"])!)) } : {}),
    };
    const { error } = str(args["id"])
      ? await supabase.from("achievements").update(row as Database["public"]["Tables"]["achievements"]["Update"]).eq("id", str(args["id"]))
      : await supabase.from("achievements").insert(row as Database["public"]["Tables"]["achievements"]["Insert"]);
    if (error) throw error;
    return { ok: true, mutated: true, label: "Conquista salva", summary: str(args["title"]) };
  }
  if (op === "review_challenge") {
    const { error } = await supabase.rpc("review_festival_challenge", { _entry_id: str(args["id"]), _approve: Boolean(args["approve"]) });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Desafio avaliado", summary: args["approve"] ? "Aprovado" : "Recusado" };
  }
  const { data, error } = await supabase.rpc("review_game_submission", { _submission_id: str(args["id"]), _approve: Boolean(args["approve"]) });
  if (error) throw error;
  return { ok: true, mutated: true, label: "Envio avaliado", summary: args["approve"] ? "Aprovado e publicado" : "Recusado", data };
}

async function execUsersChat(supabase: SupabaseClient<Database>, caller: AdminCaller, args: Args): Promise<ToolExecResult> {
  const op = str(args["op"]);
  if (op === "search_users") {
    const { data, error } = await supabase.rpc("admin_list_users", { _search: str(args["search"]) });
    if (error) throw error;
    return { ok: true, mutated: false, label: "Busca de usuários", summary: `${data?.length ?? 0} encontrados`, data: (data ?? []).slice(0, 30) };
  }
  if (op === "get_farcoins") {
    const { data, error } = await supabase.rpc("admin_get_farcoins", { _email: str(args["email"]) });
    if (error) throw error;
    return { ok: true, mutated: false, label: "Saldo de Farcoins", summary: str(args["email"]), data };
  }
  if (op === "adjust_farcoins") {
    const { data, error } = await supabase.rpc("admin_adjust_farcoins", { _email: str(args["email"]), _amount: Math.round(num(args["amount"]) ?? 0), _set: Boolean(args["set_exact"]) });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Farcoins atualizados", summary: `${str(args["email"])} → ${data} FC`, data };
  }
  if (op === "send_chat") {
    const { data: prof } = await supabase.from("profiles").select("username").eq("user_id", caller.userId).maybeSingle();
    const { error } = await supabase.from("chat_messages").insert({
      user_id: caller.userId,
      author_name: prof?.username ?? "Admin",
      body: str(args["body"]).slice(0, 500),
      game_id: typeof args["game_id"] === "string" && args["game_id"] ? args["game_id"] : null,
    });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Mensagem enviada no chat", summary: str(args["body"]).slice(0, 60) };
  }
  if (op === "edit_chat") {
    const { error } = await supabase.rpc("admin_edit_chat_message", { _message_id: str(args["message_id"]), _body: str(args["body"]) });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Mensagem editada", summary: str(args["message_id"]) };
  }
  if (op === "delete_chat") {
    const { error } = await supabase.rpc("admin_delete_chat_message", { _message_id: str(args["message_id"]), _reason: str(args["reason"]) || "Admin AI" });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Mensagem apagada", summary: str(args["message_id"]) };
  }
  if (op === "ban_user") {
    const { data, error } = await supabase.rpc("admin_ban_user", { _target_user_id: str(args["target_user_id"]), _duration_key: str(args["duration_key"]), _reason: str(args["reason"]) });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Usuário banido", summary: `${str(args["duration_key"])} · ${str(args["reason"])}`, data };
  }
  if (op === "unban_user") {
    const { error } = await supabase.rpc("admin_unban_user", { _ban_id: str(args["ban_id"]), _note: str(args["reason"]) || "Unbanned via Admin AI" });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Banimento removido", summary: str(args["ban_id"]) };
  }
  if (op === "set_role") {
    if (!caller.isOwner) return { ok: false, mutated: false, label: "Alterar cargo", summary: "Apenas o Owner pode alterar cargos." };
    const { error } = await supabase.rpc("owner_set_user_role", { _target_user_id: str(args["target_user_id"]), _new_role: str(args["role"]) as AppRole });
    if (error) throw error;
    return { ok: true, mutated: true, label: "Cargo atualizado", summary: str(args["role"]) };
  }
  if (!caller.isOwner) return { ok: false, mutated: false, label: "Estilo do cargo", summary: "Apenas o Owner pode editar estilos de cargos." };
  const { error } = await supabase.rpc("owner_update_role_style", {
    _role: str(args["role"]) as AppRole,
    _label: str(args["label"]),
    _color: str(args["color"]),
    _badge_bg: str(args["badge_bg"]),
  });
  if (error) throw error;
  return { ok: true, mutated: true, label: "Estilo atualizado", summary: str(args["role"]) };
}

const READABLE_TABLES = [
  "games", "site_news", "daily_tasks", "site_texts", "site_backgrounds", "chat_messages", "support_messages",
  "achievements", "user_achievements", "reward_codes", "code_redemptions", "content_creators", "creator_support",
  "festival_polls", "festival_votes", "festivals", "festival_challenges", "farcoin_packages", "farcoin_orders",
  "game_submissions", "challenge_entries", "task_completions", "game_favorites", "game_purchases", "game_activity",
  "recently_played", "friendships", "profiles", "role_configs",
] as const;

async function execReadTable(supabase: SupabaseClient<Database>, args: Args): Promise<ToolExecResult> {
  const table = str(args["table"]);
  const limit = Math.min(Math.max(1, Math.round(num(args["limit"]) ?? 30)), 100);
  const id = str(args["id"]);
  const search = str(args["search"]).toLowerCase();
  if (table === "site_text_keys") {
    const keys = search ? TEXT_KEYS.filter((k) => k.toLowerCase().includes(search)) : [...TEXT_KEYS];
    return { ok: true, mutated: false, label: "Chaves de texto", summary: `${keys.length} chaves`, data: keys };
  }
  if (table === "moderation_logs") {
    const { data, error } = await supabase.rpc("admin_list_moderation_logs", { _limit: limit });
    if (error) throw error;
    return { ok: true, mutated: false, label: "Leitura de logs", summary: `${data?.length ?? 0} registros`, data };
  }
  if (!READABLE_TABLES.includes(table as (typeof READABLE_TABLES)[number])) {
    return { ok: false, mutated: false, label: "Leitura", summary: `Tabela não permitida: ${table}` };
  }
  const { data, error } = await supabase.from(table as (typeof READABLE_TABLES)[number]).select("*").limit(search || id ? 300 : limit);
  if (error) throw error;
  let rows = (data ?? []) as Record<string, unknown>[];
  if (id) rows = rows.filter((row) => row["id"] === id || row["user_id"] === id || row["game_id"] === id);
  if (search) rows = rows.filter((row) => JSON.stringify(row).toLowerCase().includes(search));
  rows = rows.slice(0, limit);
  return { ok: true, mutated: false, label: `Leitura: ${table}`, summary: `${rows.length} registros`, data: rows };
}