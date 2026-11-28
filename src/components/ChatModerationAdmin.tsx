import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePrefs } from '@/lib/i18n';
import { usePublicRoles } from '@/lib/roles';
import { UserIdentity } from '@/components/RoleBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function ChatModerationAdmin() {
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const [filter, setFilter] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const msgs = useQuery({
    queryKey: ['admin-chat-moderation'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel(`admin-chat-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, () => {
        void qc.invalidateQueries({ queryKey: ['admin-chat-moderation'] });
      })
      .subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [qc]);

  const roles = usePublicRoles((msgs.data ?? []).map((m) => m.user_id));
  const q = filter.trim().toLowerCase();
  const visible = (msgs.data ?? []).filter(
    (m) => !q || m.author_name.toLowerCase().includes(q) || m.body.toLowerCase().includes(q),
  );

  const remove = async (id: string) => {
    if (!confirm(t('confirmCommunityDelete'))) return;
    setBusyId(id);
    try {
      const { error } = await supabase.rpc('admin_delete_chat_message', {
        _message_id: id,
        _reason: 'Deleted from chat moderation',
      });
      if (error) throw error;
      toast.success(t('messageDeleted'));
      await qc.invalidateQueries({ queryKey: ['admin-chat-moderation'] });
      await qc.invalidateQueries({ queryKey: ['chat'] });
      await qc.invalidateQueries({ queryKey: ['admin-moderation-logs'] });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('chatModeration')}</h2>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t('searchChatMessages')} className="pl-9" />
        </div>
      </div>

      {msgs.isPending ? (
        <p className="text-sm text-muted-foreground">{t('loading')}</p>
      ) : !visible.length ? (
        <p className="text-sm text-muted-foreground">{t('noMessages')}</p>
      ) : (
        <div className="divide-y rounded-2xl bg-card ring-1 ring-border">
          {visible.map((m) => (
            <div key={m.id} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <UserIdentity username={m.author_name} role={roles.data?.[m.user_id] ?? 'user'} />
                  <time className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString(lang)}</time>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm">{m.body}</p>
              </div>
              <Button size="icon" variant="destructive" disabled={busyId === m.id} aria-label={t('delete')} onClick={() => void remove(m.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}