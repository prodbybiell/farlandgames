import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins, MessageCircle, Newspaper, Send, Trash2 } from 'lucide-react';
import { useFarcoins } from '@/lib/farcoins';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AssistantChat } from '@/components/AssistantChat';
import { SupportChat } from '@/components/SupportChat';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { UserIdentity } from '@/components/RoleBadge';
import { usePublicRoles } from '@/lib/roles';
import { FriendChat } from '@/components/FriendChat';

export function CommunityHeader() {
  const { t, lang } = usePrefs();
  const { user, profile, role, isMod } = useAuth();
  const qc = useQueryClient();
  const balance = useFarcoins();
  const coins = <span className="flex items-center gap-1 text-xs font-semibold" title={t('farcoins')} aria-live="polite"><Coins className="h-4 w-4 text-primary" />{balance.isError ? '—' : balance.isPending ? '…' : balance.data?.toLocaleString(lang)}</span>;
  const [newsOpen, setNewsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const news = useQuery({ queryKey: ['latest-news'], enabled: newsOpen, queryFn: async () => {
    const { data, error } = await supabase.from('site_news').select('*').eq('published', true).eq('pending_update', false).order('created_at', { ascending: false }).limit(1);
    if (error) throw error; return data?.[0] ?? null;
  }});
  const messages = useQuery({ queryKey: ['chat', user?.id], enabled: chatOpen && !!user, queryFn: async () => {
    const { data, error } = await supabase.from('chat_messages').select('*').is('game_id', null).order('created_at', { ascending: false }).limit(100);
    if (error) throw error; return (data ?? []).reverse();
  }});
  const roles = usePublicRoles((messages.data ?? []).map((m) => m.user_id));
  useEffect(() => {
    if (!chatOpen || !user) return;
    const channel = supabase.channel(`chat-${crypto.randomUUID()}`).on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, () => { void qc.invalidateQueries({ queryKey: ['chat'] }); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [chatOpen, user?.id, qc]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [messages.data]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user || !body.trim()) return;
    setBusy(true);
    const displayName = profile?.username ?? 'Player';
    const { error } = await supabase.from('chat_messages').insert({ user_id: user.id, author_name: displayName, body: body.trim() });
    if (error) toast.error(error.message); else { setBody(''); await qc.invalidateQueries({ queryKey: ['chat'] }); }
    setBusy(false);
  };
  const removeMessage = async (id: string, isOwn: boolean) => {
    if (!confirm(t('confirmCommunityDelete'))) return;
    const { error } = isMod && !isOwn
      ? await supabase.rpc('admin_delete_chat_message', { _message_id: id, _reason: 'Removed in chat' })
      : await supabase.from('chat_messages').delete().eq('id', id);
    if (error) toast.error(error.message);
    else void qc.invalidateQueries({ queryKey: ['chat'] });
  };
  return <div className="flex shrink-0 items-center [&_button]:h-8 [&_button]:w-8 sm:[&_button]:h-9 sm:[&_button]:w-9">
    <Dialog open={newsOpen} onOpenChange={setNewsOpen}>
      <DialogTrigger asChild><Button variant="ghost" size="icon" title={t('news')} aria-label={t('news')}><Newspaper className="h-5 w-5" /></Button></DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
        <DialogTitle>{t('news')}</DialogTitle><DialogDescription>{news.data?.title ?? t('noNews')}</DialogDescription>
        {news.isPending ? <p>{t('loading')}</p> : news.isError ? <Button variant="outline" onClick={() => news.refetch()}>{t('retry')}</Button> : news.data && <><time className="text-xs text-muted-foreground">{new Date(news.data.created_at).toLocaleDateString(lang)}</time><p className="whitespace-pre-wrap break-words text-sm">{news.data.body}</p></>}
      </DialogContent>
    </Dialog>
    <Dialog open={chatOpen} onOpenChange={setChatOpen}>
      <DialogTrigger asChild><Button variant="ghost" size="icon" title={t('chat')} aria-label={t('chat')}><MessageCircle className="h-5 w-5" /></Button></DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] rounded-lg">
        <DialogTitle className="flex items-center gap-3">{t('chat')}{user && <span className="flex items-center gap-1">{coins} Farcoins</span>}</DialogTitle><DialogDescription>{user ? 'FarlandGames' : t('signInChat')}</DialogDescription>
        {!user ? <Button asChild><Link to="/auth">{t('login')}</Link></Button> : <>
          <div ref={list} className="h-[min(40dvh,360px)] space-y-3 overflow-y-auto border-y py-3" aria-live="polite">
            {messages.isPending ? <p>{t('loading')}</p> : messages.isError ? <Button variant="outline" onClick={() => messages.refetch()}>{t('retry')}</Button> : !messages.data?.length ? <p className="text-sm text-muted-foreground">{t('noMessages')}</p> : messages.data.map(m => <div key={m.id} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <UserIdentity username={m.author_name} role={roles.data?.[m.user_id] ?? 'user'} />
                  <time className="shrink-0 text-xs text-muted-foreground">{new Date(m.created_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</time>
                  {m.edited_at && <span className="text-xs text-muted-foreground">{t('editedMessage')}</span>}
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{m.body}</p>
              </div>
              {(m.user_id === user.id || isMod) && <Button size="icon" variant="ghost" title={t('delete')} aria-label={t('delete')} onClick={() => void removeMessage(m.id, m.user_id === user.id)}><Trash2 className="h-4 w-4" /></Button>}
            </div>)}
          </div>
          <form onSubmit={send} className="space-y-2">
            {profile && <div className="flex items-center gap-2 text-xs text-muted-foreground"><UserIdentity username={profile.username} role={role} link={false} /></div>}
            <div className="flex gap-2"><Input aria-label={t('chatMessage')} placeholder={t('chatMessage')} required maxLength={500} value={body} onChange={e => setBody(e.target.value)} /><Button type="submit" size="icon" disabled={busy || !body.trim()} title={t('sendMessage')} aria-label={t('sendMessage')}><Send className="h-4 w-4" /></Button></div>
          </form>
        </>}
      </DialogContent>
    </Dialog>
    <AssistantChat />
    <SupportChat />
    <FriendChat />
    {user && coins}
  </div>;
}
