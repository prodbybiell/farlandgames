import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export function useVerification(username: string) {
  return useQuery({ queryKey: ['verification', username.toLowerCase()], staleTime: 30_000, refetchInterval: 60_000, queryFn: async () => {
    const { data, error } = await supabase.rpc('get_user_verification', { _username: username });
    if (error) throw error;
    return data;
  }});
}