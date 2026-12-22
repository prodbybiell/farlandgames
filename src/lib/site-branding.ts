import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const BRANDING_KEYS = ['branding_mascot_url', 'branding_color'] as const;
export function validBrandColor(value: string) { return /^#[0-9a-f]{6}$/i.test(value) ? value : ''; }
export function useSiteBranding() {
  return useQuery({ queryKey: ['site-branding'], staleTime: 30000, queryFn: async () => {
    const { data, error } = await supabase.from('site_texts').select('text_key,content').eq('lang', 'en').in('text_key', [...BRANDING_KEYS]);
    if (error) throw error;
    return {
      mascot: data?.find(row => row.text_key === 'branding_mascot_url')?.content || '/mascote.png',
      color: validBrandColor(data?.find(row => row.text_key === 'branding_color')?.content || ''),
    };
  }});
}
