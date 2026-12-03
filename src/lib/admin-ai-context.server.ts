import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { LANGS, TEXT_KEYS } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/games";
import { ACHIEVEMENT_ACTIONS, RARITIES } from "@/lib/festival-rules";

export type AdminCaller = { userId: string; isOwner: boolean };

export async function buildAdminSiteSnapshot(supabase: SupabaseClient<Database>, caller: AdminCaller) {
  const [
    gamesRes,
    newsRes,
    tasksRes,
    textsRes,
    bgsRes,
    festivalsRes,
    challengesRes,
    pollsRes,
    packagesRes,
    creatorsRes,
    codesRes,
    achievementsRes,
    submissionsRes,
    entriesRes,
    rolesRes,
    usersRes,
    bansRes,
  ] = await Promise.all([
    supabase
      .from("games")
      .select("id,slug,title,author_name,category,published,pending_update,is_paid,price,show_play_button,source_type,source_url,redirect_url,thumbnail_url,intro_background_url,preview_video_url,plays")
      .order("created_at", { ascending: false })
      .limit(120),
    supabase
      .from("site_news")
      .select("id,title,body,published,pending_update,created_at")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("daily_tasks")
      .select("id,title,description,game_id,task_date,reward_coins,min_seconds,pending_update")
      .order("task_date", { ascending: false })
      .limit(40),
    supabase.from("site_texts").select("text_key,lang,content").limit(300),
    supabase
      .from("site_backgrounds")
      .select("id,name,image_path,published,admin_only")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("festivals").select("id,name,active,starts_at,ends_at").order("id").limit(10),
    supabase.from("festival_challenges").select("id,slot,title,description,game_id").order("slot").limit(10),
    supabase.from("festival_polls").select("id,title,options,published,created_at").order("created_at", { ascending: false }).limit(20),
    supabase
      .from("farcoin_packages")
      .select("id,coins,price_cents,festival_coins,festival_price_cents,published,sort_order")
      .order("sort_order")
      .limit(20),
    supabase.from("content_creators").select("id,name,code,published").order("name").limit(40),
    supabase
      .from("reward_codes")
      .select("id,code,coins,game_id,max_uses,uses,active,expires_at")
      .order("code")
      .limit(40),
    supabase.from("achievements").select("id,title,description,rarity,action,target_count,published").order("action").order("target_count").limit(250),
    supabase
      .from("game_submissions")
      .select("id,title,author_name,category,status,source_type,created_at")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("challenge_entries")
      .select("id,user_id,challenge_id,status,evidence,created_at")
      .eq("status", "submitted")
      .order("created_at", { ascending: false })
      .limit(30),
    supabase.from("role_configs").select("role,label,color,badge_bg").order("role").limit(10),
    supabase.rpc("admin_list_users", { _search: "" }),
    supabase.rpc("admin_list_bans", { _only_active: true }),
  ]);

  const users = (usersRes.data ?? []).slice(0, 40).map((u) => ({
    user_id: u.user_id,
    username: u.username,
    email: u.email,
    role: u.role,
    is_banned: u.is_banned,
  }));

  return {
    caller: { userId: caller.userId, role: caller.isOwner ? "owner" : "admin" },
    nowUtc: new Date().toISOString(),
    reference: {
      categories: CATEGORIES,
      languages: Object.keys(LANGS),
      siteTextKeys: TEXT_KEYS,
      rarities: Object.keys(RARITIES),
      achievementActions: Object.keys(ACHIEVEMENT_ACTIONS),
      banDurations: ["1h", "24h", "3d", "7d", "14d", "30d", "permanent"],
    },
    counts: {
      games: (gamesRes.data ?? []).length,
      news: (newsRes.data ?? []).length,
      dailyTasks: (tasksRes.data ?? []).length,
      backgrounds: (bgsRes.data ?? []).length,
      usersListed: users.length,
      activeBans: (bansRes.data ?? []).length,
      pendingSubmissions: (submissionsRes.data ?? []).filter((s) => s.status === "pending").length,
      pendingChallenges: (entriesRes.data ?? []).length,
    },
    games: gamesRes.data ?? [],
    siteNews: newsRes.data ?? [],
    dailyTasks: tasksRes.data ?? [],
    siteTextOverrides: textsRes.data ?? [],
    siteBackgrounds: bgsRes.data ?? [],
    festivals: festivalsRes.data ?? [],
    festivalChallenges: challengesRes.data ?? [],
    festivalPolls: pollsRes.data ?? [],
    farcoinPackages: packagesRes.data ?? [],
    contentCreators: creatorsRes.data ?? [],
    rewardCodes: codesRes.data ?? [],
    achievements: achievementsRes.data ?? [],
    gameSubmissions: submissionsRes.data ?? [],
    pendingChallengeEntries: entriesRes.data ?? [],
    roleConfigs: rolesRes.data ?? [],
    users,
    activeBans: (bansRes.data ?? []).slice(0, 30),
  };
}