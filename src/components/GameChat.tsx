import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageCircle, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { usePublicRoles } from '@/lib/roles';
import { UserIdentity } from '@/components/RoleBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function GameChat({ gameId, title }: { gameId: string; title: string }) {
  const { user, isMod } = useAuth();
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const key = ['game-chat', gameId, user?.id];
  const messages = useQuery({ queryKey: key, enabled: !!user, refetchInterval: 10000, queryFn: async () => {
    const { data, error } = await supabase.from('chat_messages').select('*').eq('game_id', gameId).order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    return (data ?? []).reverse();
  }});
  const roles = usePublicRoles((messages.data ?? []).map(m => m.user_id));
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { void qc.invalidateQueries({ queryKey: ['game-chat', gameId] }); }, 200);
    };
    const channel = supabase.channel(`game-chat-${gameId}-${crypto.randomUUID()}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `game_id=eq.${gameId}` }, refresh).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_messages', filter: `game_id=eq.${gameId}` }, refresh).subscribe();
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [gameId, user?.id, qc]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [messages.data]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !body.trim() || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.from('chat_messages').insert({ game_id: gameId, user_id: user.id, author_name: '', body: body.trim() });
      if (error) throw error;
      setBody('');
      await qc.invalidateQueries({ queryKey: ['game-chat', gameId] });
    } catch (e) { toast.error((e as Error).message); }
    finally { setBusy(false); }
  };
  const remove = async (id: string, own: boolean) => {
    if (!confirm(t('confirmCommunityDelete'))) return;
    const { error } = isMod && !own ? await supabase.rpc('admin_delete_chat_message', { _message_id: id, _reason: `Game chat: ${title}` }) : await supabase.from('chat_messages').delete().eq('id', id).eq('game_id', gameId);
    if (error) toast.error(error.message);
    else await qc.invalidateQueries({ queryKey: ['game-chat', gameId] });
  };
  return <section className="mt-8 border-t pt-6" aria-label={`${t('chat')} · ${title}`}>
    <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><MessageCircle className="h-5 w-5 text-primary" />{t('chat')} · {title}</h2>
    {!user ? <Button asChild variant="outline"><Link to="/auth">{t('signInChat')}</Link></Button> : <>
      <div ref={list} className="max-h-80 min-h-24 space-y-3 overflow-y-auto py-3" aria-live="polite">
        {messages.isPending ? <p>{t('loading')}</p> : messages.isError ? <Button variant="outline" onClick={() => void messages.refetch()}>{t('retry')}</Button> : !messages.data?.length ? <p className="text-sm text-muted-foreground">{t('noMessages')}</p> : messages.data.map(m => <div key={m.id} className="flex items-start gap-2">
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><UserIdentity username={m.author_name} role={roles.data?.[m.user_id] ?? 'user'} /><time className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</time>{m.edited_at && <span className="text-xs text-muted-foreground">{t('editedMessage')}</span>}</div><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.body}</p></div>
          {(m.user_id === user.id || isMod) && <Button size="icon" variant="ghost" title={t('delete')} aria-label={t('delete')} onClick={() => void remove(m.id, m.user_id === user.id)}><Trash2 className="h-4 w-4" /></Button>}
        </div>)}
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2"><Input aria-label={t('chatMessage')} placeholder={t('chatMessage')} maxLength={500} required value={body} onChange={e => setBody(e.target.value)} /><Button size="icon" type="submit" disabled={busy || !body.trim()} aria-label={t('sendMessage')} title={t('sendMessage')}><Send className="h-4 w-4" /></Button></form>
    </>}
  </section>;
}