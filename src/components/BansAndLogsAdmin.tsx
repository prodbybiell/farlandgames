import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePrefs } from '@/lib/i18n';
import { banDurationLabel } from '@/lib/roles';
import { Button } from '@/components/ui/button';

type BanRow = {
  id: string;
  user_id: string;
  username: string;
  email: string | null;
  reason: string;
  duration_key: string;
  banned_by: string;
  banned_by_name: string;
  starts_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  revoked_by_name: string | null;
  revoke_reason: string | null;
  status: 'active' | 'expired' | 'revoked';
};

export function ActiveBansAdmin() {
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const [onlyActive, setOnlyActive] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const bans = useQuery({
    queryKey: ['admin-bans', onlyActive],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_list_bans', { _only_active: onlyActive });
      if (error) throw error;
      return (data ?? []) as BanRow[];
    },
  });

  const unban = async (banId: string) => {
    if (!confirm(t('confirmUnban'))) return;
    setBusyId(banId);
    try {
      const { error } = await supabase.rpc('admin_unban_user', { _ban_id: banId, _note: '' });
      if (error) throw error;
      toast.success(t('banRemoved'));
      await qc.invalidateQueries();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const statusText = (s: BanRow['status']) =>
    s === 'active' ? t('statusActive') : s === 'expired' ? t('statusExpired') : t('statusRevoked');

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('activeBans')}</h2>
        <div className="flex gap-2">
          <Button size="sm" variant={onlyActive ? 'default' : 'outline'} onClick={() => setOnlyActive(true)}>{t('statusActive')}</Button>
          <Button size="sm" variant={!onlyActive ? 'default' : 'outline'} onClick={() => setOnlyActive(false)}>{t('moderationHistory')}</Button>
        </div>
      </div>

      {bans.isPending ? (
        <p className="text-sm text-muted-foreground">{t('loading')}</p>
      ) : !bans.data?.length ? (
        <p className="text-sm text-muted-foreground">{t('noBans')}</p>
      ) : (
        <div className="divide-y rounded-2xl bg-card ring-1 ring-border">
          {bans.data.map((b) => (
            <div key={b.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{b.username}</span>
                  <span className="text-xs text-muted-foreground">{b.email ?? ''}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${b.status === 'active' ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                    {statusText(b.status)}
                  </span>
                </div>
                <p className="break-words">{b.reason}</p>
                <p className="text-xs text-muted-foreground">
                  {t('banDuration')}: {banDurationLabel(b.duration_key, lang)} · {t('bannedBy')}: {b.banned_by_name} · {new Date(b.starts_at).toLocaleString(lang)}
                  {b.expires_at ? ` → ${new Date(b.expires_at).toLocaleString(lang)}` : ''}
                </p>
                {b.revoked_at && (
                  <p className="text-xs text-muted-foreground">
                    {t('unbannedBy')}: {b.revoked_by_name ?? '—'} · {new Date(b.revoked_at).toLocaleString(lang)}
                  </p>
                )}
              </div>
              {b.status === 'active' && (
                <Button size="sm" variant="outline" disabled={busyId === b.id} onClick={() => void unban(b.id)}>
                  <CheckCircle2 className="h-4 w-4" />
                  {t('unbanUser')}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

type LogRow = {
  id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  target_user_id: string | null;
  target_name: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

export function ModerationHistoryAdmin() {
  const { t, lang } = usePrefs();
  const logs = useQuery({
    queryKey: ['admin-moderation-logs'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_list_moderation_logs', { _limit: 150 });
      if (error) throw error;
      return (data ?? []) as LogRow[];
    },
  });

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">{t('moderationHistory')}</h2>
      {logs.isPending ? (
        <p className="text-sm text-muted-foreground">{t('loading')}</p>
      ) : !logs.data?.length ? (
        <p className="text-sm text-muted-foreground">{t('noLogs')}</p>
      ) : (
        <div className="divide-y rounded-2xl bg-card ring-1 ring-border">
          {logs.data.map((l) => (
            <div key={l.id} className="space-y-1 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-bold uppercase text-accent-foreground">{l.action}</span>
                  <span className="font-semibold">{l.actor_name}</span>
                  {l.target_name && <span className="text-muted-foreground">→ {l.target_name}</span>}
                </div>
                <time className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString(lang)}</time>
              </div>
              {l.details && Object.keys(l.details).length > 0 && (
                <p className="break-words text-xs text-muted-foreground">
                  {Object.entries(l.details)
                    .filter(([, v]) => v !== null && v !== '')
                    .map(([k, v]) => `${k}: ${String(v)}`)
                    .join(' · ')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}