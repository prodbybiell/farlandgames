import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export type AppRole = Database['public']['Enums']['app_role'];

export type RoleConfig = {
  role: AppRole;
  label: string;
  color: string;
  badge_bg: string;
};

export const ROLE_RANK: Record<AppRole, number> = {
  user: 1,
  mod: 2,
  content_creator: 3,
  admin: 4,
  owner: 5,
};

export const ALL_ROLES: AppRole[] = ['user', 'mod', 'content_creator', 'admin', 'owner'];

export const DEFAULT_ROLE_CONFIGS: Record<AppRole, RoleConfig> = {
  user: { role: 'user', label: 'Utilizador', color: '#cbd5e1', badge_bg: '#334155' },
  mod: { role: 'mod', label: 'MOD', color: '#34d399', badge_bg: '#064e3b' },
  content_creator: { role: 'content_creator', label: 'CONTENT CREATOR', color: '#f472b6', badge_bg: '#831843' },
  admin: { role: 'admin', label: 'ADMIN', color: '#60a5fa', badge_bg: '#1e3a8a' },
  owner: { role: 'owner', label: 'OWNER', color: '#fbbf24', badge_bg: '#78350f' },
};

export function hasMinRole(role: AppRole, min: AppRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[min];
}

export function validateUsername(raw: string): { ok: true; value: string } | { ok: false; reason: 'short' | 'long' | 'invalid' } {
  const value = raw.trim();
  if (value.length < 2) return { ok: false, reason: 'short' };
  if (value.length > 50) return { ok: false, reason: 'long' };
  if (/[\x00-\x1F\x7F/\\]/.test(value)) return { ok: false, reason: 'invalid' };
  return { ok: true, value };
}

export const BAN_DURATIONS = [
  { key: '1h', labelPt: '1 hora', labelEn: '1 hour' },
  { key: '24h', labelPt: '24 horas', labelEn: '24 hours' },
  { key: '3d', labelPt: '3 dias', labelEn: '3 days' },
  { key: '7d', labelPt: '7 dias', labelEn: '7 days' },
  { key: '14d', labelPt: '14 dias', labelEn: '14 days' },
  { key: '30d', labelPt: '30 dias', labelEn: '30 days' },
  { key: 'permanent', labelPt: 'Permanente', labelEn: 'Permanent' },
] as const;

export type BanDurationKey = (typeof BAN_DURATIONS)[number]['key'];

export function banDurationLabel(key: string, lang: string): string {
  const item = BAN_DURATIONS.find((d) => d.key === key);
  if (!item) return key;
  return lang === 'pt' ? item.labelPt : item.labelEn;
}

export function isBanCurrentlyActive(ban: { revoked_at?: string | null; expires_at?: string | null } | null | undefined, now = Date.now()): boolean {
  if (!ban || ban.revoked_at) return false;
  if (!ban.expires_at) return true;
  return new Date(ban.expires_at).getTime() > now;
}

export function useRoleConfigs() {
  return useQuery({
    queryKey: ['role-configs'],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('role_configs').select('role, label, color, badge_bg');
      if (error) throw error;
      const map: Record<AppRole, RoleConfig> = { ...DEFAULT_ROLE_CONFIGS };
      for (const row of data ?? []) {
        map[row.role] = row;
      }
      return map;
    },
  });
}

export function usePublicRoles(userIds: string[]) {
  const unique = [...new Set(userIds.filter(Boolean))].sort();
  return useQuery({
    queryKey: ['public-roles', unique.join(',')],
    enabled: unique.length > 0,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_public_roles', { _user_ids: unique });
      if (error) throw error;
      const map: Record<string, AppRole> = {};
      for (const row of data ?? []) {
        map[row.user_id] = row.role;
      }
      return map;
    },
  });
}

export async function signAvatarUrl(avatarPath: string | null | undefined): Promise<string | null> {
  if (!avatarPath) return null;
  const { data, error } = await supabase.storage.from('avatars').createSignedUrl(avatarPath, 300);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}