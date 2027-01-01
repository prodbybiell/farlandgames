import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { signAvatarUrl } from '@/lib/roles';
import { UserAvatar } from './RoleBadge';

export function GlobalNotice() {
  const notice = useQuery({
    queryKey: ['site-notice'],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('site_notices').select('author_id,message,text_color,background_color').eq('id', true).eq('enabled', true).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const authorId = notice.data?.author_id;
  const author = useQuery({
    queryKey: ['site-notice-author', authorId],
    enabled: !!authorId,
    queryFn: async () => {
      if (!authorId) return null;
      const { data, error } = await supabase.from('profiles').select('username,avatar_path').eq('user_id', authorId).maybeSingle();
      if (error) throw error;
      return data ? { username: data.username, avatarUrl: await signAvatarUrl(data.avatar_path) } : null;
    },
  });
  if (!notice.data) return null;
  return <aside role="status" aria-label="Aviso da equipe" className="fixed right-3 top-20 z-30 flex max-w-[min(420px,calc(100vw-24px))] items-start gap-2 rounded-xl border px-3 py-2 text-sm shadow-lg" style={{ color: notice.data.text_color, backgroundColor: notice.data.background_color }}>
    {author.data && <UserAvatar username={author.data.username} avatarUrl={author.data.avatarUrl} size="sm" />}
    <p className="min-w-0 whitespace-pre-wrap break-words"><strong>{author.data?.username ?? 'Admin'}:</strong> {notice.data.message}</p>
  </aside>;
}
