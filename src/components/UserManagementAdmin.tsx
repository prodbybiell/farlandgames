import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle2, Search, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { ALL_ROLES, BAN_DURATIONS, banDurationLabel, ROLE_RANK, type AppRole, type BanDurationKey } from '@/lib/roles';
import { UserIdentity } from '@/components/RoleBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';

type ListedUser = {
  user_id: string;
  username: string;
  email: string | null;
  avatar_path: string | null;
  role: AppRole;
  created_at: string;
  is_banned: boolean;
  active_ban_id: string | null;
  ban_reason: string | null;
  ban_duration: string | null;
  ban_expires_at: string | null;
};

export function UserManagementAdmin() {
  const { t, lang } = usePrefs();
  const { user, role: myRole, isOwner } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [banTarget, setBanTarget] = useState<ListedUser | null>(null);
  const [duration, setDuration] = useState<BanDurationKey>('24h');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const usersQuery = useQuery({
    queryKey: ['admin-users', search.trim()],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_list_users', { _search: search.trim() });
      if (error) throw error;
      return (data ?? []) as ListedUser[];
    },
  });
  const verified = useQuery({ queryKey: ['admin-verifications'], queryFn: async () => {
    const { data, error } = await supabase.from('user_verifications').select('user_id').limit(1000);
    if (error) throw error; return new Set((data ?? []).map(v => v.user_id));
  }});
  const changeVerification = async (id: string, value: boolean) => {
    setBusy(true);
    try { const { error } = await supabase.rpc('owner_set_verification', { _target_user_id: id, _verified: value }); if (error) throw error; await qc.invalidateQueries({ queryKey: ['admin-verifications'] }); await qc.invalidateQueries({ queryKey: ['verification'] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível alterar o verificado'); }
    finally { setBusy(false); }
  };

  const applyBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTarget || reason.trim().length < 3) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('admin_ban_user', {
        _target_user_id: banTarget.user_id,
        _duration_key: duration,
        _reason: reason.trim(),
      });
      if (error) throw error;
      toast.success(t('banApplied'));
      setBanTarget(null);
      setReason('');
      await qc.invalidateQueries();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const unban = async (banId: string) => {
    if (!confirm(t('confirmUnban'))) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('admin_unban_user', { _ban_id: banId, _note: '' });
      if (error) throw error;
      toast.success(t('banRemoved'));
      await qc.invalidateQueries();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (targetUserId: string, newRole: AppRole) => {
    setBusy(true);
    try {
      const { error } = await supabase.rpc('owner_set_user_role', { _target_user_id: targetUserId, _new_role: newRole });
      if (error) throw error;
      toast.success(t('roleUpdated'));
      await qc.invalidateQueries();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t('userManagement')}</h2>
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchUsers')}
            className="pl-9"
          />
        </div>
      </div>

      {usersQuery.isPending ? (
        <p className="text-sm text-muted-foreground">{t('loading')}</p>
      ) : !usersQuery.data?.length ? (
        <p className="text-sm text-muted-foreground">{t('noUsersFound')}</p>
      ) : (
        <div className="divide-y rounded-2xl bg-card ring-1 ring-border">
          {usersQuery.data.map((u) => {
            const canBan = u.user_id !== user?.id && u.role !== 'owner' && ROLE_RANK[myRole] > ROLE_RANK[u.role];
            return (
              <div key={u.user_id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <UserIdentity username={u.username} role={u.role} />
                  <p className="truncate text-xs text-muted-foreground">
                    {u.email ?? '—'} · {t('memberSince')}: {new Date(u.created_at).toLocaleDateString(lang)}
                  </p>
                  {u.is_banned && (
                    <p className="text-xs font-medium text-destructive">
                      {t('statusActive')}: {u.ban_duration ? banDurationLabel(u.ban_duration, lang) : ''} — {u.ban_reason}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {isOwner && <div className="flex items-center gap-2"><Switch id={`verified-${u.user_id}`} aria-label={`Verificado para ${u.username}`} checked={verified.data?.has(u.user_id) ?? false} disabled={busy || verified.isPending || verified.isError} onCheckedChange={v => void changeVerification(u.user_id, v)} /><Label htmlFor={`verified-${u.user_id}`}>Verificado</Label></div>}
                  {isOwner && u.user_id !== user?.id && (
                    <div className="flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-muted-foreground" />
                      <select
                        aria-label={`Role for ${u.username}`}
                        disabled={busy}
                        value={u.role}
                        onChange={(e) => void changeRole(u.user_id, e.target.value as AppRole)}
                        className="h-9 rounded-md border bg-background px-2 text-xs font-semibold"
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>{r.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {u.is_banned && u.active_ban_id ? (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => { if (u.active_ban_id) void unban(u.active_ban_id); }}>
                      <CheckCircle2 className="h-4 w-4" />
                      {t('unbanUser')}
                    </Button>
                  ) : canBan ? (
                    <Button size="sm" variant="destructive" disabled={busy} onClick={() => { setBanTarget(u); setDuration('24h'); setReason(''); }}>
                      <Ban className="h-4 w-4" />
                      {t('banUser')}
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!banTarget} onOpenChange={(open) => { if (!open) setBanTarget(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-lg">
          <DialogTitle>{t('banUser')}: {banTarget?.username}</DialogTitle>
          <DialogDescription>{banTarget?.email ?? ''}</DialogDescription>
          <form onSubmit={applyBan} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="ban-duration">{t('banDuration')}</Label>
              <select
                id="ban-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value as BanDurationKey)}
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                {BAN_DURATIONS.map((d) => (
                  <option key={d.key} value={d.key}>{lang === 'pt' ? d.labelPt : d.labelEn}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ban-reason">{t('banReason')}</Label>
              <Textarea id="ban-reason" required minLength={3} maxLength={500} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setBanTarget(null)}>{t('cancel')}</Button>
              <Button type="submit" variant="destructive" disabled={busy || reason.trim().length < 3}>
                <Ban className="h-4 w-4" />
                {t('banUser')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}