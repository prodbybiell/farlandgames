import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import type { Database } from '@/integrations/supabase/types';

type SocialTable = 'friendships' | 'friend_messages' | 'game_invites' | 'trades';
export function useSocialUpdates(tables: SocialTable[], enabled = true) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = tables.join(',');
  useEffect(() => {
    if (!enabled || !user) return;
    const channel = supabase.channel(`social-${user.id}-${crypto.randomUUID()}`);
    for (const table of key.split(',') as SocialTable[]) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        void qc.invalidateQueries({ queryKey: [table] });
      });
    }
    channel.subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id, enabled, key, qc]);
}

export function useFriends(enabled = true) {
  const { user } = useAuth();
  return useQuery({ queryKey: ['friendships', user?.id], enabled: enabled && !!user, queryFn: async () => {
    if (!user) return [];
    const { data, error } = await supabase.from('friendships').select('*').or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`).order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    const ids = (data ?? []).map(f => f.requester_id === user.id ? f.recipient_id : f.requester_id);
    if (!ids.length) return [];
    const { data: profiles, error: pe } = await supabase.from('profiles').select('user_id,username').in('user_id', ids);
    if (pe) throw pe;
    return (data ?? []).map(f => ({ ...f, friend: profiles?.find(p => p.user_id === (f.requester_id === user.id ? f.recipient_id : f.requester_id)) }));
  }});
}

export type Trade = Database['public']['Tables']['trades']['Row'];
export type Inventory = { user_id: string; username: string; games: { id: string; title: string }[]; banners: { id: string; name: string; quantity: number }[] };
export function parseInventory(value: unknown): Inventory {
  if (!value || typeof value !== 'object' || !('user_id' in value) || !('username' in value) || !('games' in value) || !('banners' in value)) throw new Error('Inventário indisponível');
  if (typeof value.user_id !== 'string' || typeof value.username !== 'string' || !Array.isArray(value.games) || !Array.isArray(value.banners)) throw new Error('Inventário inválido');
  const games = value.games.flatMap((g: unknown) => g && typeof g === 'object' && 'id' in g && 'title' in g && typeof g.id === 'string' && typeof g.title === 'string' ? [{ id: g.id, title: g.title }] : []);
  const banners = value.banners.flatMap((b: unknown) => b && typeof b === 'object' && 'id' in b && 'name' in b && typeof b.id === 'string' && typeof b.name === 'string' ? [{ id: b.id, name: b.name, quantity: 'quantity' in b && typeof b.quantity === 'number' ? b.quantity : 1 }] : []);
  return { user_id: value.user_id, username: value.username, games, banners };
}
export function nextVote(current: number, chosen: 1 | -1): number { return current === chosen ? 0 : chosen; }
export function canChooseGameSlug(role: string): boolean { return role === 'owner'; }

export function expandBannerCopies(id: string, requested: number, available: number, otherSelected = 0): string[] {
  const safeRequested = Number.isFinite(requested) ? Math.floor(requested) : 0;
  const count = Math.max(0, Math.min(safeRequested, Math.floor(available), 10 - Math.max(0, Math.floor(otherSelected))));
  return Array.from({ length: count }, () => id);
}

export function summarizeCopies(items: string[]): string[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts].map(([item, count]) => count > 1 ? `${item} ×${count}` : item);
}