import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
export const farpassRewardsQuery = queryOptions({ queryKey: ['farpass-rewards'], queryFn: async () => { const { data, error } = await supabase.rpc('get_current_farpass_rewards'); if (error) throw error; return data; } });
