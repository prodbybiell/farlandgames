import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { injectGameAuthBridge } from '@/lib/game-auth';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import type { Game } from '@/lib/games';
import { AuthForm } from './AuthForm';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { GameLoadingScreen } from './SplashScreen';

export function GameRuntime({ game, showLoading = false }: { game: Game; showLoading?: boolean }) {
  const { user } = useAuth();
  const { t } = usePrefs();
  const frame = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [login, setLogin] = useState(false);
  const [frameReady, setFrameReady] = useState(!showLoading);
  const [minimumDone, setMinimumDone] = useState(!showLoading);
  const [leaving, setLeaving] = useState(false);
  const [revealed, setRevealed] = useState(!showLoading);

  useEffect(() => {
    const controller = new AbortController();
    setHtml(null);
    setError(false);
    if (game.source_type === 'html' && !game.redirect_url) {
      fetch(game.source_url, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error('load');
          return response.text();
        })
        .then((text) => setHtml(injectGameAuthBridge(text)))
        .catch(() => {
          if (!controller.signal.aborted) setError(true);
        });
    }
    return () => controller.abort();
  }, [game.source_url, game.source_type, game.redirect_url]);

  useEffect(() => {
    setFrameReady(!showLoading);
    setMinimumDone(!showLoading);
    setLeaving(false);
    setRevealed(!showLoading);
    if (!showLoading) return;
    const minimum = window.setTimeout(() => setMinimumDone(true), 900);
    const fallback = window.setTimeout(() => setFrameReady(true), 5000);
    return () => {
      window.clearTimeout(minimum);
      window.clearTimeout(fallback);
    };
  }, [game.id, showLoading]);

  useEffect(() => {
    if (!showLoading || !frameReady || !minimumDone || revealed) return;
    setLeaving(true);
    const timer = window.setTimeout(() => setRevealed(true), 300);
    return () => window.clearTimeout(timer);
  }, [showLoading, frameReady, minimumDone, revealed]);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow && event.data?.type === 'farland:auth-request') setLogin(true);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  useEffect(() => {
    if (!user) return;
    let stopped = false;
    let session: string | null = null;
    const start = () => {
      if (document.visibilityState !== 'visible') return;
      void supabase.rpc('start_play_session', { _game_id: game.id }).then(({ data, error: sessionError }) => {
        if (!stopped && !sessionError) session = data;
      });
    };
    start();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && session) void supabase.rpc('heartbeat_play_session', { _session_id: session });
    }, 15000);
    const visibility = () => {
      session = null;
      start();
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [game.id, user?.id]);

  const loaded = () => setFrameReady(true);

  return (
    <div className="relative h-full w-full">
      {error ? <p role="alert" className="p-6">{t('Could not load the game.')}</p> : game.source_type === 'html' && !game.redirect_url ? html === null ? <p className="p-6">{t('Loading game…')}</p> : <iframe ref={frame} title={game.title} srcDoc={html} onLoad={loaded} className="h-full w-full border-0" allow="autoplay; fullscreen; gamepad" sandbox="allow-scripts allow-pointer-lock" allowFullScreen /> : <iframe ref={frame} title={game.title} src={game.redirect_url || game.source_url} onLoad={loaded} className="h-full w-full border-0" allow="autoplay; fullscreen; gamepad" allowFullScreen />}
      {!user && <Button size="sm" variant="secondary" className="absolute bottom-2 left-2 h-auto max-w-[calc(100%-1rem)] whitespace-normal text-left text-xs" onClick={() => setLogin(true)}>Don't want to lose your {game.title} data? Log in!</Button>}
      <Dialog open={login} onOpenChange={setLogin}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md"><DialogTitle>Log in</DialogTitle><DialogDescription>Log in to track play time, XP and rewards. Progress saving depends on the game's support; external game accounts remain separate.</DialogDescription>{user ? <p>You're signed in.</p> : <AuthForm onSuccess={() => setLogin(false)} />}</DialogContent></Dialog>
      {showLoading && !revealed && <GameLoadingScreen title={game.title} leaving={leaving} />}
    </div>
  );
}
