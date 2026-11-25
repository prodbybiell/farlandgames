import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';

export function useFarcoins() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['farcoins', user?.id], enabled: !!user, queryFn: async () => {
    if (!user) return 0;
    const { data, error } = await supabase.from('farcoin_balances').select('balance').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return data?.balance ?? 0;
  }});
  useEffect(() => {
    if (!user) return;
    const refresh = () => { void qc.invalidateQueries({ queryKey: ['farcoins', user.id] }); };
    const channel = supabase.channel(`coins-${user.id}-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'farcoin_balances', filter: `user_id=eq.${user.id}` }, refresh)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'farcoin_balances', filter: `user_id=eq.${user.id}` }, refresh)
      .subscribe(status => { if (status === 'SUBSCRIBED') refresh(); });
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id, qc]);
  return query;
}