import { useEffect, useRef, useState } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import * as Primitive from '@radix-ui/react-dialog';
import { needsAnswer, onConsentChange, readChoice, saveChoices } from '@/lib/consent';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Dialog, DialogPortal, DialogOverlay, DialogTitle, DialogDescription } from './ui/dialog';

export function CookieConsent() {
  const path = useRouterState({ select: s => s.location.pathname });
  const policy = path === '/privacy' || path === '/terms';
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [gpc, setGpc] = useState(false);
  const [framed, setFramed] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.self !== window.top) { setFramed(true); return; }
    const refresh = () => { setGpc('globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true); setAnalytics(readChoice('analytics') === 'granted'); };
    refresh(); let active = true;
    void needsAnswer(['analytics']).then(required => { if (active) setOpen(required); });
    const cleanup = onConsentChange(refresh);
    return () => { active = false; cleanup(); };
  }, []);
  useEffect(() => {
    if (!open || policy) return;
    const application = document.getElementById('app-content-root');
    if (application) application.inert = true;
    return () => { if (application) application.inert = false; };
  }, [open, policy]);
  useEffect(() => {
    if (!open || !policy || !panel.current) return;
    const previous = document.body.style.paddingBottom;
    const resize = () => { document.body.style.paddingBottom = `${panel.current?.getBoundingClientRect().height ?? 0}px`; };
    const observer = new ResizeObserver(resize); observer.observe(panel.current); resize();
    return () => { observer.disconnect(); document.body.style.paddingBottom = previous; };
  }, [open, policy, settings]);
  const save = (granted: boolean) => { saveChoices({ analytics: granted ? 'granted' : 'denied' }); setOpen(false); setSettings(false); };
  const content = <>
    {policy ? <h2 className="text-lg font-semibold">Cookies e privacidade</h2> : <DialogTitle>Cookies e privacidade</DialogTitle>}
    {policy ? <p className="text-sm text-muted-foreground">Contamos visitas sem identificar você. Se aceitar, também medimos cliques. Isso nos ajuda a melhorar o site.</p> : <DialogDescription>Contamos visitas sem identificar você. Se aceitar, também medimos cliques. Isso nos ajuda a melhorar o site.</DialogDescription>}
    <p className="text-sm"><Link to="/privacy" className="text-primary underline">Política de privacidade</Link> · <Link to="/terms" className="text-primary underline">Termos de uso</Link></p>
    {settings && <div className="space-y-4 rounded-lg border p-3">
      <div><strong className="text-sm">Necessários — sempre ativos</strong><p className="text-xs text-muted-foreground">Mantêm a versão do site e a sua sessão quando inicia sessão.</p></div>
      <div className="flex items-center justify-between gap-3"><label htmlFor="cookie-analytics" className="text-sm">Estatísticas, fornecidas pela Lovable</label><Switch id="cookie-analytics" checked={analytics && !gpc} disabled={gpc} onCheckedChange={setAnalytics} /></div>
      {gpc && <p className="text-sm">O sinal de privacidade do seu navegador mantém esta opção desativada.</p>}
      <Button className="w-full" variant="outline" onClick={() => save(analytics && !gpc)}>Salvar preferências</Button>
    </div>}
    <div className="grid grid-cols-2 gap-2"><Button variant="outline" className="h-auto min-h-10 whitespace-normal" onClick={() => save(false)}>Rejeitar todos</Button><Button variant="outline" className="h-auto min-h-10 whitespace-normal" onClick={() => save(true)}>Aceitar todos</Button></div>
    <Button variant="ghost" onClick={() => setSettings(value => !value)}>Configurações de cookies</Button>
  </>;
  if (framed) return null;
  return <>
    <Button variant="outline" size="sm" className="fixed bottom-24 right-2 z-[80] text-xs md:bottom-3" onClick={() => { setAnalytics(readChoice('analytics') === 'granted'); setSettings(true); setOpen(true); }}>Configurações de cookies</Button>
    {policy ? open && <section ref={panel} aria-label="Cookies e privacidade" className="fixed inset-x-0 bottom-0 z-[100] max-h-[65dvh] space-y-3 overflow-y-auto border-t bg-card p-4 shadow-lg sm:mx-auto sm:max-w-xl sm:rounded-t-xl">{content}</section> : <Dialog open={open} onOpenChange={value => { if (value) setOpen(true); }}><DialogPortal><DialogOverlay className="z-[100]" /><Primitive.Content onEscapeKeyDown={e => e.preventDefault()} onPointerDownOutside={e => e.preventDefault()} onInteractOutside={e => e.preventDefault()} className="fixed left-1/2 top-1/2 z-[101] grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-2xl border bg-card p-6 shadow-lg">{content}</Primitive.Content></DialogPortal></Dialog>}
  </>;
}
