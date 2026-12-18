import { useEffect, useState } from 'react';
import { Download, Share, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { usePrefs } from '@/lib/i18n';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

function isStandaloneDisplay() {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function InstallAppButton() {
  const { t } = usePrefs();
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [standalone, setStandalone] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const updateDisplay = () => setStandalone(isStandaloneDisplay());
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setPromptEvent(null);
      setStandalone(true);
    };
    const ua = navigator.userAgent;
    setIos(/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
    updateDisplay();
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    media.addEventListener('change', updateDisplay);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      media.removeEventListener('change', updateDisplay);
    };
  }, []);

  if (standalone || (!promptEvent && !ios)) return null;

  const install = async () => {
    if (!promptEvent) {
      setHelpOpen(true);
      return;
    }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') setPromptEvent(null);
  };

  return (
    <>
      <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1.5 rounded-full px-2.5 text-xs sm:h-9 sm:px-3" onClick={() => void install()} aria-label={t('Install App')}>
        <Download className="h-4 w-4" />
        <span className="sm:hidden">{t('Install')}</span>
        <span className="hidden sm:inline">{t('Install App')}</span>
      </Button>
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-2xl sm:max-w-sm">
          <DialogTitle className="flex items-center gap-2"><Smartphone className="h-5 w-5 text-primary" />{t('Install FarlandGames')}</DialogTitle>
          <DialogDescription>{t('Add the app to your iPhone or iPad home screen.')}</DialogDescription>
          <div className="rounded-xl bg-card p-4 text-sm leading-6">
            <p className="flex items-start gap-2"><Share className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{t('Tap Share and then Add to Home Screen.')}</span></p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
