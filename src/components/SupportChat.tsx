import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Headset, Send } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type Row = { id: string; thread_user_id: string; sender_id: string; from_admin: boolean; body: string; created_at: string };

export function SupportChat({ triggerLabel }: { triggerLabel?: string } = {}) {
  const { user, isAdmin } = useAuth();
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [thread, setThread] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const rows = useQuery({ queryKey: ['support', user?.id], enabled: open && !!user, queryFn: async () => {
    const { data, error } = await supabase.from('support_messages').select('*').order('created_at').limit(1000);
    if (error) throw error; return (data ?? []) as Row[];
  } });
  useEffect(() => {
    if (!open || !user) return;
    const ch = supabase.channel(`support-${crypto.randomUUID()}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages' }, () => { void qc.invalidateQueries({ queryKey: ['support'] }); }).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [open, user?.id, qc]);
  const active = isAdmin ? thread : user?.id ?? null;
  const shown = (rows.data ?? []).filter(r => r.thread_user_id === active);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [shown.length]);
  const threads = isAdmin ? [...new Map((rows.data ?? []).map(r => [r.thread_user_id, r])).values()].reverse() : [];
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user || !active || !text.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('support_messages').insert({ thread_user_id: active, sender_id: user.id, from_admin: isAdmin && active !== user.id, body: text.trim() });
    if (error) toast.error(error.message); else { setText(''); await qc.invalidateQueries({ queryKey: ['support'] }); }
    setBusy(false);
  };
  return <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) setThread(null); }}>
    <DialogTrigger asChild>
      {triggerLabel ? (
        <Button variant="default"><Headset className="h-4 w-4" />{triggerLabel}</Button>
      ) : (
        <Button variant="ghost" size="icon" title={t('Chat with admins')} aria-label={t('Chat with admins')}><Headset className="h-5 w-5" /></Button>
      )}
    </DialogTrigger>
    <DialogContent className="w-[calc(100%-2rem)] rounded-lg">
      <DialogTitle>{isAdmin ? t('Support · conversations') : t('Chat with admins')}</DialogTitle>
      <DialogDescription>{!user ? t('Log in to talk to the team.') : isAdmin ? t('Reply to players who opened support.') : t('Only you and the admins can see this conversation.')}</DialogDescription>
      {!user ? <Button asChild><Link to="/auth">{t('login')}</Link></Button>
      : isAdmin && !thread ? <div className="max-h-[50dvh] space-y-2 overflow-y-auto">
          {rows.isPending ? <p className="text-sm">…</p> : threads.length === 0 ? <p className="text-sm text-muted-foreground">{t('No conversations yet.')}</p>
          : threads.map(r => <Button key={r.thread_user_id} variant="outline" className="h-auto w-full flex-col items-start whitespace-normal text-left" onClick={() => setThread(r.thread_user_id)}>
              <span className="text-xs text-muted-foreground">{t('Player')} {r.thread_user_id.slice(0, 8)} · {new Date(r.created_at).toLocaleString(lang)}</span>
              <span className="line-clamp-2 break-words text-sm">{r.body}</span>
            </Button>)}
        </div>
      : <>
          {isAdmin && <Button variant="ghost" size="sm" className="w-fit" onClick={() => setThread(null)}>← {t('Conversations')}</Button>}
          <div ref={list} className="h-[min(40dvh,360px)] space-y-2 overflow-y-auto border-y py-3" aria-live="polite">
            {shown.length === 0 && <p className="text-sm text-muted-foreground">{t('Write your message. An admin will reply here.')}</p>}
            {shown.map(m => { const mine = m.sender_id === user.id; return <div key={m.id} className={`w-fit max-w-[85%] rounded-lg px-3 py-2 text-sm ${mine ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
              {m.from_admin && !mine && <p className="text-xs font-semibold">{t('Admin')}</p>}
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
            </div>; })}
          </div>
          <form onSubmit={send} className="flex gap-2"><Input aria-label={t('chatMessage')} placeholder={t('chatMessage')} maxLength={1000} value={text} onChange={e => setText(e.target.value)} /><Button type="submit" size="icon" disabled={busy || !text.trim()} aria-label={t('Send')}><Send className="h-4 w-4" /></Button></form>
        </>}
    </DialogContent>
  </Dialog>;
}
