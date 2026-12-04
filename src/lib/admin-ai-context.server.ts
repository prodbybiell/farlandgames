import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { LANGS } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/games";
import { ACHIEVEMENT_ACTIONS, RARITIES } from "@/lib/festival-rules";

export type AdminCaller = { userId: string; isOwner: boolean };

export async function buildAdminSiteSnapshot(supabase: SupabaseClient<Database>, caller: AdminCaller) {
  const [
    gamesRes,
    newsRes,
    tasksRes,
    bgsRes,
    festivalsRes,
    challengesRes,
    pollsRes,
    packagesRes,
    creatorsRes,
    codesRes,
    achCountRes,
    submissionsRes,
    entriesRes,
    rolesRes,
    usersCountRes,
    bansRes,
  ] = await Promise.all([
    supabase
      .from("games")
      .select("id,slug,title,category,published,pending_update,is_paid,price")
      .order("created_at", { ascending: false })
      .limit(120),
    supabase
      .from("site_news")
      .select("id,title,published,pending_update,created_at")
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("daily_tasks")
      .select("id,title,game_id,task_date,reward_coins,min_seconds,pending_update")
      .order("task_date", { ascending: false })
      .limit(15),
    supabase
      .from("site_backgrounds")
      .select("id,name,image_path,published,admin_only")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase.from("festivals").select("id,name,active,starts_at,ends_at").order("id").limit(10),
    supabase.from("festival_challenges").select("id,slot,title,description,game_id").order("slot").limit(10),
    supabase.from("festival_polls").select("id,title,options,published").order("created_at", { ascending: false }).limit(10),
    supabase
      .from("farcoin_packages")
      .select("id,coins,price_cents,festival_coins,festival_price_cents,published,sort_order")
      .order("sort_order")
      .limit(20),
    supabase.from("content_creators").select("id,name,code,published").order("name").limit(25),
    supabase
      .from("reward_codes")
      .select("id,code,coins,game_id,max_uses,uses,active,expires_at")
      .order("code")
      .limit(25),
    supabase.from("achievements").select("id", { count: "exact", head: true }),
    supabase
      .from("game_submissions")
      .select("id,title,author_name,category,status,source_type,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("challenge_entries")
      .select("id,user_id,challenge_id,status,evidence,created_at")
      .eq("status", "submitted")
      .order("created_at", { ascending: false })
      .limit(15),
    supabase.from("role_configs").select("role,label,color,badge_bg").order("role").limit(10),
    supabase.from("profiles").select("user_id", { count: "exact", head: true }),
    supabase.rpc("admin_list_bans", { _only_active: true }),
  ]);

  const games = gamesRes.data ?? [];
  const gamesIndex = games.map((g) => `${g.id}|${g.slug}|${g.title}|${g.category}|${g.published ? "pub" : g.pending_update ? "next" : "hid"}${g.is_paid ? `|${g.price ?? 0}FC` : ""}`);

  return {
    caller: { userId: caller.userId, role: caller.isOwner ? "owner" : "admin" },
    nowUtc: new Date().toISOString(),
    reference: {
      categories: CATEGORIES,
      languages: Object.keys(LANGS),
      rarities: Object.keys(RARITIES),
      achievementActions: Object.keys(ACHIEVEMENT_ACTIONS),
      banDurations: ["1h", "24h", "3d", "7d", "14d", "30d", "permanent"],
    },
    counts: {
      games: games.length,
      publishedGames: games.filter((g) => g.published).length,
      hiddenGames: games.filter((g) => !g.published && !g.pending_update).length,
      queuedGames: games.filter((g) => g.pending_update).length,
      news: (newsRes.data ?? []).length,
      dailyTasks: (tasksRes.data ?? []).length,
      backgrounds: (bgsRes.data ?? []).length,
      achievements: achCountRes.count ?? 0,
      users: usersCountRes.count ?? 0,
      activeBans: (bansRes.data ?? []).length,
      pendingSubmissions: (submissionsRes.data ?? []).length,
      pendingChallenges: (entriesRes.data ?? []).length,
    },
    gamesIndex,
    siteNews: newsRes.data ?? [],
    dailyTasks: tasksRes.data ?? [],
    siteBackgrounds: bgsRes.data ?? [],
    festivals: festivalsRes.data ?? [],
    festivalChallenges: challengesRes.data ?? [],
    festivalPolls: pollsRes.data ?? [],
    farcoinPackages: packagesRes.data ?? [],
    contentCreators: creatorsRes.data ?? [],
    rewardCodes: codesRes.data ?? [],
    pendingSubmissions: submissionsRes.data ?? [],
    pendingChallengeEntries: entriesRes.data ?? [],
    roleConfigs: rolesRes.data ?? [],
    activeBans: (bansRes.data ?? []).slice(0, 15),
  };
}