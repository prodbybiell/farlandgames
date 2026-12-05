import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Crown } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { usePrefs } from '@/lib/i18n';
import { ALL_ROLES, DEFAULT_ROLE_CONFIGS, useRoleConfigs, type AppRole, type RoleConfig } from '@/lib/roles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const EXAMPLES: Record<AppRole, string> = {
  user: 'Player123',
  mod: 'ModLucas',
  content_creator: 'CreatorAna',
  admin: 'AdminPedro',
  owner: 'FarlandOwner',
};

export function RoleStylesAdmin() {
  const { t } = usePrefs();
  const { isOwner } = useAuth();
  const qc = useQueryClient();
  const configs = useRoleConfigs();
  const [drafts, setDrafts] = useState<Record<AppRole, RoleConfig>>(DEFAULT_ROLE_CONFIGS);
  const [busyRole, setBusyRole] = useState<AppRole | null>(null);

  useEffect(() => {
    if (configs.data) setDrafts(configs.data);
  }, [configs.data]);

  if (!isOwner) {
    return <p className="text-sm text-muted-foreground">{t('ownerOnlyRoles')}</p>;
  }

  const save = async (role: AppRole) => {
    const d = drafts[role];
    setBusyRole(role);
    try {
      const { error } = await supabase.rpc('owner_update_role_style', {
        _role: role,
        _label: d.label.trim(),
        _color: d.color,
        _badge_bg: d.badge_bg,
      });
      if (error) throw error;
      toast.success(t('roleStyleUpdated'));
      await qc.invalidateQueries({ queryKey: ['role-configs'] });
      await qc.invalidateQueries({ queryKey: ['admin-moderation-logs'] });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusyRole(null);
    }
  };

  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Crown className="h-5 w-5 text-primary" />
        {t('roleManagement')}
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        {ALL_ROLES.map((role) => {
          const d = drafts[role];
          return (
            <div key={role} className="space-y-3 rounded-2xl bg-card p-5 ring-1 ring-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold" style={role !== 'user' ? { color: d.color } : undefined}>
                  {EXAMPLES[role]}
                </span>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ color: d.color, backgroundColor: d.badge_bg }}>
                  {d.label}
                </span>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`label-${role}`}>{t('roleLabel')}</Label>
                <Input
                  id={`label-${role}`}
                  maxLength={24}
                  value={d.label}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [role]: { ...prev[role], label: e.target.value } }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor={`color-${role}`}>{t('badgeTextColor')}</Label>
                  <input
                    id={`color-${role}`}
                    type="color"
                    value={d.color}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [role]: { ...prev[role], color: e.target.value } }))}
                    className="h-10 w-full cursor-pointer rounded-md border bg-background p-1"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`bg-${role}`}>{t('badgeBgColor')}</Label>
                  <input
                    id={`bg-${role}`}
                    type="color"
                    value={d.badge_bg}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [role]: { ...prev[role], badge_bg: e.target.value } }))}
                    className="h-10 w-full cursor-pointer rounded-md border bg-background p-1"
                  />
                </div>
              </div>
              <Button size="sm" disabled={busyRole === role} onClick={() => void save(role)}>
                {busyRole === role ? t('loading') : t('save')}
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}