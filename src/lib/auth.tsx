import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { hasMinRole, isBanCurrentlyActive, signAvatarUrl, type AppRole } from "@/lib/roles";

export type UserProfile = {
  user_id: string;
  username: string;
  avatar_path: string | null;
  avatar_url: string | null;
  created_at: string;
};

export type ActiveBan = {
  id: string;
  reason: string;
  duration_key: string;
  starts_at: string;
  expires_at: string | null;
};

type Ctx = {
  user: User | null;
  profile: UserProfile | null;
  role: AppRole;
  isMod: boolean;
  isAdmin: boolean;
  isOwner: boolean;
  activeBan: ActiveBan | null;
  ready: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
};

const EMPTY: Ctx = {
  user: null,
  profile: null,
  role: "user",
  isMod: false,
  isAdmin: false,
  isOwner: false,
  activeBan: null,
  ready: false,
  refreshAuth: async () => {},
  signOut: async () => {},
};

const AuthContext = createContext<Ctx>(EMPTY);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [state, setState] = useState<Omit<Ctx, "refreshAuth" | "signOut">>({
    user: null,
    profile: null,
    role: "user",
    isMod: false,
    isAdmin: false,
    isOwner: false,
    activeBan: null,
    ready: false,
  });

  const load = useCallback(async (user: User | null) => {
    if (!user) {
      setState({ user: null, profile: null, role: "user", isMod: false, isAdmin: false, isOwner: false, activeBan: null, ready: true });
      return;
    }
    const [profRes, roleRes, banRes] = await Promise.all([
      supabase.from("profiles").select("user_id, username, avatar_path, created_at").eq("user_id", user.id).maybeSingle(),
      supabase.rpc("get_public_roles", { _user_ids: [user.id] }),
      supabase.rpc("get_my_active_ban"),
    ]);
    const role: AppRole = roleRes.data?.[0]?.role ?? "user";
    const rawBan = banRes.data?.[0] ?? null;
    const activeBan = rawBan && isBanCurrentlyActive(rawBan) ? rawBan : null;
    const p = profRes.data;
    const avatar_url = p?.avatar_path ? await signAvatarUrl(p.avatar_path) : null;
    const profile: UserProfile | null = p ? { ...p, avatar_url } : null;
    const blocked = !!activeBan;
    setState({
      user,
      profile,
      role,
      isMod: !blocked && hasMinRole(role, "mod"),
      isAdmin: !blocked && hasMinRole(role, "admin"),
      isOwner: !blocked && hasMinRole(role, "owner"),
      activeBan,
      ready: true,
    });
  }, []);

  const refreshAuth = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await load(data.user ?? null);
  }, [load]);

  const signOut = useCallback(async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    setState({ user: null, profile: null, role: "user", isMod: false, isAdmin: false, isOwner: false, activeBan: null, ready: true });
  }, [qc]);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => void load(session?.user ?? null), 0);
    });
    supabase.auth.getSession().then(({ data }) => void load(data.session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, [load]);

  // Realtime subscription on user_bans for instant kick on ban and instant restoration on unban
  useEffect(() => {
    const uid = state.user?.id;
    if (!uid) return;
    const ch = supabase
      .channel(`user-bans-${uid}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "user_bans", filter: `user_id=eq.${uid}` }, () => {
        void load(state.user);
        void qc.invalidateQueries();
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [state.user?.id, load, qc]);

  // Automatic expiration timer for temporary bans
  useEffect(() => {
    const exp = state.activeBan?.expires_at;
    if (!exp || !state.user) return;
    const ms = new Date(exp).getTime() - Date.now();
    if (ms <= 0) {
      void load(state.user);
      return;
    }
    const timer = setTimeout(() => {
      void load(state.user);
      void qc.invalidateQueries();
    }, Math.min(ms + 250, 2_147_000_000));
    return () => clearTimeout(timer);
  }, [state.activeBan?.expires_at, state.user, load, qc]);

  return <AuthContext.Provider value={{ ...state, refreshAuth, signOut }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
