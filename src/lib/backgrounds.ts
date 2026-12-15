import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type Background = { id: string; name: string; image_path: string; published: boolean; admin_only: boolean; creator_only?: boolean; url: string };
export function availableBackgrounds<T extends { published: boolean }>(rows: T[]) {
  return rows.filter(row => row.published);
}
export function resolveBackground(rows: Background[], id: string) {
  return availableBackgrounds(rows).find(row => row.id === id) ?? null;
}
export const backgroundOptions = (admin = false, adminView = admin, viewerId = '') => queryOptions({
  queryKey: ['backgrounds', admin, adminView, viewerId],
  staleTime: 60_000,
  refetchInterval: 60_000,
  queryFn: async (): Promise<Background[]> => {
    let query = supabase.from('site_backgrounds').select('*').order('created_at', { ascending: false });
    if (!admin) query = query.eq('published', true);
    if (!adminView) query = query.eq('admin_only', false);
    const { data, error } = await query;
    if (error) throw error;
    return Promise.all((data ?? []).map(async row => {
      const { data: image, error: imageError } = await supabase.storage.from('site-backgrounds').createSignedUrl(row.image_path, 300);
      if (imageError) throw imageError;
      return { ...row, url: image.signedUrl };
    }));
  },
});