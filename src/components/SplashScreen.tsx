import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

function LoadingArtwork() {
  return (
    <div className="app-splash-art flex flex-col items-center gap-5 text-center">
      <img src="/mascote.png" alt="Mascote FarlandGames" width={160} height={160} fetchPriority="high" className="app-mascot-float h-32 w-32 rounded-3xl object-contain sm:h-40 sm:w-40" />
      <div>
        <p className="font-display text-2xl font-extrabold">FarlandGames</p>
        <p className="mt-1 text-sm text-muted-foreground">A preparar os seus jogos…</p>
      </div>
      <div className="h-1.5 w-44 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="app-loading-bar h-full rounded-full bg-primary" />
      </div>
    </div>
  );
}

export function SplashScreen() {
  const [state, setState] = useState<'showing' | 'leaving' | 'hidden'>('showing');

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!standalone && sessionStorage.getItem('fg-splash-seen') === '1') {
      setState('hidden');
      return;
    }
    sessionStorage.setItem('fg-splash-seen', '1');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fade = window.setTimeout(() => setState('leaving'), reduced ? 300 : 1500);
    const hide = window.setTimeout(() => setState('hidden'), reduced ? 350 : 1850);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(hide);
    };
  }, []);

  if (state === 'hidden') return null;
  return (
    <div className={`app-splash fixed inset-0 z-[100] flex items-center justify-center bg-background px-6 transition-opacity duration-300 ${state === 'leaving' ? 'pointer-events-none opacity-0' : 'opacity-100'}`} role="status" aria-label="A abrir FarlandGames">
      <LoadingArtwork />
      <Button variant="ghost" size="sm" className="absolute bottom-6" onClick={() => setState('hidden')}>Passar introdução</Button>
    </div>
  );
}

export function GameLoadingScreen({ title, leaving }: { title: string; leaving: boolean }) {
  return (
    <div className={`app-splash absolute inset-0 z-40 flex items-center justify-center bg-background px-6 transition-opacity duration-300 ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`} role="status" aria-label={`A carregar ${title}`}>
      <LoadingArtwork />
    </div>
  );
}
