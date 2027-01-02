import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Gamepad2, MessageSquare, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { useFriends, useSocialUpdates } from '@/lib/social';
import { usePrefs } from '@/lib/i18n';
import { CallButton } from '@/components/VoiceCalls';
import { BlockUserButton } from '@/components/BlockUserButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export function FriendChat({ friendId, username, gameId }: { friendId?: string; username?: string; gameId?: string }) {
  const { user } = useAuth();
  const { t } = usePrefs();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(friendId ?? '');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const friends = useFriends(open);
  useSocialUpdates(['friendships', 'friend_messages', 'game_invites'], open);
  const messages = useQuery({ queryKey: ['friend_messages', user?.id, active], enabled: open && !!user && !!active, queryFn: async () => {
    if (!user || !active) return [];
    const { data, error } = await supabase.from('friend_messages').select('*').or(`and(sender_id.eq.${user.id},recipient_id.eq.${active}),and(sender_id.eq.${active},recipient_id.eq.${user.id})`).order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    return (data ?? []).reverse();
  } });
  const invites = useQuery({ queryKey: ['game_invites', user?.id], enabled: open && !!user, queryFn: async () => {
    if (!user) return [];
    const { data, error } = await supabase.from('game_invites').select('*,games(title,slug)').eq('recipient_id', user.id).eq('status', 'pending').order('created_at', { ascending: false }).limit(50);
    if (error) throw error; return data ?? [];
  } });
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
    if (open && active) {
      input.current?.focus();
      void supabase.rpc('mark_friend_messages_read', { _friend_id: active });
    }
  }, [messages.data, active, open]);
  const act = async (action: () => PromiseLike<{ error: { message: string } | null }>) => {
    setBusy(true);
    try { const { error } = await action(); if (error) throw error; await qc.invalidateQueries({ queryKey: ['friend_messages'] }); await qc.invalidateQueries({ queryKey: ['game_invites'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : t('Could not complete the action')); }
    finally { setBusy(false); input.current?.focus(); }
  };
  if (!user) return null;
  const activeName = username ?? friends.data?.find(f => f.friend?.user_id === active)?.friend?.username;
  const title = gameId ? t('Invite friends to play') : activeName ? t('Chat · {username}', { username: activeName }) : t('Friends chat');
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="ghost" size={friendId ? 'sm' : 'icon'} aria-label={gameId ? t('Invite friends to play') : t('Friends chat')} title={gameId ? t('Invite friends to play') : t('Friends chat')}>{gameId ? <Gamepad2 /> : <MessageSquare />}{friendId && t('Message')}</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto" aria-describedby={undefined}><DialogTitle>{title}</DialogTitle>{active && !gameId && <div className="flex flex-wrap items-center gap-2"><CallButton friendId={active} /><BlockUserButton blockedId={active} username={activeName ?? ''} /></div>}
      {invites.data?.map(i => <div key={i.id} className="flex flex-wrap items-center gap-2 border-b py-2"><span className="min-w-0 flex-1 text-sm">{t('Invitation')} · {i.games?.title ?? t('Game')}{i.note && ` · ${i.note}`}</span><Button size="icon" aria-label={t('Accept invitation')} disabled={busy} onClick={() => { void act(async () => { const r = await supabase.rpc('respond_game_invite', { _invite_id: i.id, _accept: true }); if (!r.error && r.data) await navigate({ to: '/game/$slug', params: { slug: r.data } }); return r; }); }}><Check /></Button><Button size="icon" variant="outline" aria-label={t('Decline invitation')} disabled={busy} onClick={() => void act(() => supabase.rpc('respond_game_invite', { _invite_id: i.id, _accept: false }))}><X /></Button></div>)}
      {!friendId && <div className="flex flex-wrap gap-2">{friends.isPending ? <p>{t('loading')}</p> : friends.isError ? <Button onClick={() => void friends.refetch()}>{t('retry')}</Button> : friends.data?.filter(f => f.status === 'accepted' && f.friend).map(f => <Button key={f.id} size="sm" variant={active === f.friend?.user_id ? 'default' : 'outline'} onClick={() => { setActive(f.friend?.user_id ?? ''); setText(''); }}>{f.friend?.username}</Button>)}{friends.data?.filter(f => f.status === 'accepted').length === 0 && <p className="text-sm text-muted-foreground">{t('No accepted friendships yet.')}</p>}</div>}
      {active && (gameId ? <Button disabled={busy} onClick={() => void act(async () => { const r = await supabase.rpc('send_game_invite', { _friend_id: active, _game_id: gameId }); if (!r.error) toast.success(t('Invitation sent')); return r; })}><Gamepad2 />{t('Invite {username}', { username: activeName ?? '' })}</Button> : <><div ref={list} className="h-[35dvh] space-y-3 overflow-y-auto border-y py-3" aria-live="polite">{messages.isError ? <Button onClick={() => void messages.refetch()}>{t('retry')}</Button> : messages.isPending ? <p>{t('loading')}</p> : messages.data?.map(m => <div key={m.id} className={`w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm ${m.sender_id === user.id ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>{m.body}</div>)}</div><form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (!text.trim()) return; void act(async () => { const r = await supabase.rpc('send_friend_message', { _friend_id: active, _body: text.trim() }); if (!r.error) setText(''); return r; }); }}><Input ref={input} aria-label={t('Private message')} maxLength={1000} value={text} onChange={e => setText(e.target.value)} /><Button type="submit" size="icon" aria-label={t('Send private message')} disabled={busy || !text.trim()}><Send /></Button></form></>)}
    </DialogContent></Dialog>;
}
