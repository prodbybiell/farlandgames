import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useSiteTexts() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  return useQuery({ queryKey: ['site-texts'], enabled: hydrated, staleTime: 30000, refetchInterval: 30000, queryFn: async () => {
    const { data, error } = await supabase.from('site_texts').select('text_key,lang,content').limit(2000);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map(row => [`${row.lang}:${row.text_key}`, row.content]));
  }});
}