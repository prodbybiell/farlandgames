import { useState } from 'react';
import { Bot, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useServerFn } from '@tanstack/react-start';
import { askAssistant } from '@/lib/assistant.functions';
import { usePrefs } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type Msg = { role: 'user' | 'assistant'; content: string };

export function AssistantChat() {
  const ask = useServerFn(askAssistant);
  const { t } = usePrefs();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (v: boolean) => { setOpen(v); if (!v) setMsgs([]); };
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); const body = text.trim(); if (!body || busy) return;
    const next = [...msgs, { role: 'user' as const, content: body }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const r = await ask({ data: { messages: next } });
      const fallback = 'error' in r && r.error === 'credits'
        ? t('The AI is temporarily unavailable because the site has run out of AI credits. Contact the administrators through support chat.')
        : 'error' in r && r.error === 'busy'
          ? t('The AI is busy right now. Wait a few seconds and try again.')
          : t('I could not answer right now. Please try again shortly.');
      setMsgs([...next, { role: 'assistant', content: 'text' in r && r.text ? r.text : fallback }]);
    } catch { setMsgs([...next, { role: 'assistant', content: t('I could not answer right now. Please try again shortly.') }]); }
    setBusy(false);
  };
  return <Dialog open={open} onOpenChange={change}>
    <DialogTrigger asChild><Button variant="ghost" size="icon" title={t('AI assistant')} aria-label={t('AI assistant')}><Bot className="h-5 w-5" /></Button></DialogTrigger>
    <DialogContent className="w-[calc(100%-2rem)] rounded-lg">
      <DialogTitle className="flex items-center gap-2"><Bot className="h-5 w-5 text-primary" />Farland IA</DialogTitle>
      <DialogDescription>{t('Ask about games, Farcoins, tasks and the site. This conversation is deleted when you close it.')}</DialogDescription>
      <div className="h-[min(45dvh,380px)] space-y-3 overflow-y-auto border-y py-3" aria-live="polite">
        {msgs.length === 0 && <p className="text-sm text-muted-foreground">{t('Example: "How do I earn Farcoins?"')}</p>}
        {msgs.map((m, i) => m.role === 'user'
          ? <p key={i} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">{m.content}</p>
          : <div key={i} className="prose prose-sm max-w-none break-words text-sm text-foreground dark:prose-invert"><ReactMarkdown>{m.content}</ReactMarkdown></div>)}
        {busy && <p className="text-sm text-muted-foreground">{t('Typing…')}</p>}
      </div>
      <form onSubmit={send} className="flex gap-2"><Input autoFocus aria-label={t('chatMessage')} placeholder={t('chatMessage')} maxLength={2000} value={text} onChange={e => setText(e.target.value)} /><Button type="submit" size="icon" disabled={busy || !text.trim()} aria-label={t('Send')}><Send className="h-4 w-4" /></Button></form>
    </DialogContent>
  </Dialog>;
}
