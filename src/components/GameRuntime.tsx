import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { injectGameAuthBridge } from '@/lib/game-auth';
import { useAuth } from '@/lib/auth';
import type { Game } from '@/lib/games';
import { AuthForm } from './AuthForm';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';

export function GameRuntime({ game }: { game: Game }) {
 const { user } = useAuth();
 const frame = useRef<HTMLIFrameElement>(null);
 const [html, setHtml] = useState<string | null>(null);
 const [error, setError] = useState('');
 const [login, setLogin] = useState(false);
 useEffect(() => {
  const controller = new AbortController();
  setHtml(null); setError('');
  if (game.source_type === 'html' && !game.redirect_url) {
   fetch(game.source_url,{signal:controller.signal}).then(r => { if(!r.ok) throw new Error('Não foi possível carregar o jogo.'); return r.text(); }).then(text => setHtml(injectGameAuthBridge(text))).catch(e => {if(!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Falha ao carregar');});
  }
  return () => controller.abort();
 },[game.source_url,game.source_type,game.redirect_url]);
 useEffect(() => {
  const receive = (event: MessageEvent) => { if(event.source === frame.current?.contentWindow && event.data?.type === 'farland:auth-request') setLogin(true); };
  window.addEventListener('message',receive); return () => window.removeEventListener('message',receive);
 },[]);
 useEffect(() => {
  if(!user) return;
  let stopped=false; let session: string | null=null;
  const start = () => { if(document.visibilityState !== 'visible') return; void supabase.rpc('start_play_session',{_game_id:game.id}).then(({data,error})=>{if(!stopped&&!error)session=data;}); };
  start();
  const timer=setInterval(()=>{ if(document.visibilityState === 'visible' && session) void supabase.rpc('heartbeat_play_session',{_session_id:session}); },15000);
  const visibility=()=>{session=null;start();};
  document.addEventListener('visibilitychange',visibility);
  return ()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',visibility);};
 },[game.id,user?.id]);
 return <div className="relative h-full w-full">
  {error ? <p role="alert" className="p-6">{error}</p> : game.source_type === 'html' && !game.redirect_url ? html === null ? <p className="p-6">Carregando jogo…</p> : <iframe ref={frame} title={game.title} srcDoc={html} className="h-full w-full border-0" allow="autoplay; fullscreen; gamepad" sandbox="allow-scripts allow-pointer-lock" allowFullScreen /> : <iframe ref={frame} title={game.title} src={game.redirect_url || game.source_url} className="h-full w-full border-0" allow="autoplay; fullscreen; gamepad" allowFullScreen />}
  <Button size="sm" variant="secondary" className="absolute bottom-2 left-2" onClick={()=>setLogin(true)}>{user ? 'Conta FarlandGames' : 'Entrar no FarlandGames'}</Button>
  <Dialog open={login} onOpenChange={setLogin}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md"><DialogTitle>Conta FarlandGames</DialogTitle><DialogDescription>A sessão do FarlandGames não substitui contas de serviços externos.</DialogDescription>{user ? <p>Sessão iniciada no FarlandGames.</p> : <AuthForm onSuccess={()=>setLogin(false)} />}</DialogContent></Dialog>
 </div>;
}
