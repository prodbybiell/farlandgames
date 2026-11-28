import { useEffect, useState } from 'react';
import { Ban, Clock, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { banDurationLabel } from '@/lib/roles';
import { Button } from '@/components/ui/button';
import { SupportChat } from '@/components/SupportChat';

function formatRemaining(expiresAt: string | null, now: number, lang: string): string {
  if (!expiresAt) return lang === 'pt' ? 'Permanente' : 'Permanent';
  const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export function BannedScreen() {
  const { activeBan, profile, signOut } = useAuth();
  const { t, lang } = usePrefs();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!activeBan?.expires_at) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeBan?.expires_at]);

  if (!activeBan) return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-lg space-y-6 rounded-2xl border border-destructive/40 bg-card p-6 text-center shadow-lg sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <Ban className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-foreground">{t('accountBannedTitle')}</h1>
          {profile && <p className="text-sm text-muted-foreground">{profile.username}</p>}
        </div>
        <div className="space-y-3 rounded-xl border bg-background p-4 text-left text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('banReason')}</p>
            <p className="mt-1 whitespace-pre-wrap break-words font-medium text-foreground">{activeBan.reason}</p>
          </div>
          <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('banDuration')}</p>
              <p className="mt-1 font-medium">{banDurationLabel(activeBan.duration_key, lang)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('banRemaining')}</p>
              <p className="mt-1 flex items-center gap-1.5 font-medium">
                <Clock className="h-4 w-4 text-primary" />
                {formatRemaining(activeBan.expires_at, now, lang)}
              </p>
            </div>
          </div>
          {activeBan.expires_at && (
            <p className="text-xs text-muted-foreground">
              {t('banEndsAt')}: {new Date(activeBan.expires_at).toLocaleString(lang)}
            </p>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{t('bannedRestrictionNotice')}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <SupportChat triggerLabel={t('contactAdmins')} />
          <Button variant="outline" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" />
            {t('logout')}
          </Button>
        </div>
      </div>
    </div>
  );
}