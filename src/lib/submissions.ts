import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type Submission = Tables<'game_submissions'>;
export const CONTACT_EMAIL = 'bxelseven@gmail.com';
export function illustrativeCounts(random = Math.random) {
  const players = 500 + Math.floor(random() * 500);
  return { players, visits: players + 300 + Math.floor(random() * 700) };
}
export async function uploadSubmissionAsset(file: File, userId: string) {
  const path = `${userId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`;
  const { error } = await supabase.storage.from('game-assets').upload(path, file, {
    contentType: file.name.endsWith('.html') ? 'text/html' : file.type,
  });
  if (error) throw error;
  const result = await supabase.storage.from('game-assets').createSignedUrl(path, 315360000);
  if (result.error) throw result.error;
  return result.data.signedUrl;
}