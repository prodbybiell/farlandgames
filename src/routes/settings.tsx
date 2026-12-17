import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Coins, KeyRound, Trash2, Upload, User } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth';
import { TwoFactorSettings } from '@/components/TwoFactor';
import { CountrySettings } from '@/components/Leaderboards';
import { useFarcoins } from '@/lib/farcoins';
import { usePrefs } from '@/lib/i18n';
import { validateUsername } from '@/lib/roles';
import { UserAvatar, UserIdentity } from '@/components/RoleBadge';
import { PasswordInput } from '@/components/PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/settings')({
  head: () => ({
    meta: [
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { title: 'Account Settings — FarlandGames' },
      { name: 'description', content: 'Update your username, profile photo, and account password on FarlandGames.' },
      { property: 'og:title', content: 'Account Settings — FarlandGames' },
      { property: 'og:description', content: 'Update your username, profile photo, and account password on FarlandGames.' },
    ],
  }),
  component: SettingsPage,
});

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function SettingsPage() {
  const { t, lang } = usePrefs();
  const { user, profile, role, ready, refreshAuth } = useAuth();
  const balance = useFarcoins();
  const [username, setUsername] = useState('');
  const [busyProfile, setBusyProfile] = useState(false);
  const [busyAvatar, setBusyAvatar] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busyPw, setBusyPw] = useState(false);

  useEffect(() => {
    if (profile?.username) setUsername(profile.username);
  }, [profile?.username]);

  if (!ready) return <p className="text-muted-foreground">{t('loading')}</p>;
  if (!user || !profile) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-card p-8 text-center ring-1 ring-border">
        <p className="mb-4 text-muted-foreground">{t('login')}</p>
        <Button asChild><Link to="/auth">{t('login')}</Link></Button>
      </div>
    );
  }

  const saveUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateUsername(username);
    if (!check.ok) {
      toast.error(t('usernameInvalid'));
      return;
    }
    if (check.value === profile.username) return;
    setBusyProfile(true);
    try {
      const { error } = await supabase.from('profiles').update({ username: check.value }).eq('user_id', user.id);
      if (error) {
        toast.error(error.code === '23505' ? t('usernameTaken') : error.message);
      } else {
        await refreshAuth();
        toast.success(t('saved'));
      }
    } finally {
      setBusyProfile(false);
    }
  };

  const uploadAvatar = async (file: File | null) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error(t('avatarFileError'));
      return;
    }
    setBusyAvatar(true);
    try {
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;
      const oldPath = profile.avatar_path;
      const { error: dbErr } = await supabase.from('profiles').update({ avatar_path: path }).eq('user_id', user.id);
      if (dbErr) throw dbErr;
      if (oldPath) void supabase.storage.from('avatars').remove([oldPath]);
      await refreshAuth();
      toast.success(t('saved'));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusyAvatar(false);
    }
  };

  const removeAvatar = async () => {
    if (!profile.avatar_path) return;
    setBusyAvatar(true);
    try {
      const oldPath = profile.avatar_path;
      const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('user_id', user.id);
      if (error) throw error;
      void supabase.storage.from('avatars').remove([oldPath]);
      await refreshAuth();
      toast.success(t('saved'));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusyAvatar(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) return;
    setBusyPw(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
        ...(currentPassword ? { current_password: currentPassword } : {}),
      } as Parameters<typeof supabase.auth.updateUser>[0]);
      if (error) toast.error(error.message);
      else {
        setCurrentPassword('');
        setNewPassword('');
        toast.success(t('passwordUpdated'));
      }
    } finally {
      setBusyPw(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{t('accountSettings')}</h1>
          <div className="mt-2"><UserIdentity username={profile.username} role={role} /></div>
        </div>
        <div className="rounded-xl border bg-card px-4 py-2 text-right">
          <p className="text-xs text-muted-foreground">Saldo público</p>
          <p className="mt-0.5 flex items-center justify-end gap-1.5 font-bold">
            <Coins className="h-4 w-4 text-primary" />
            {(balance.data ?? 0).toLocaleString(lang)} Farcoins
          </p>
        </div>
      </header>

      <section className="space-y-4 rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="flex items-center gap-2 text-lg font-bold"><User className="h-5 w-5 text-primary" />{t('profileAvatar')}</h2>
        <div className="flex flex-wrap items-center gap-4">
          <UserAvatar username={profile.username} avatarUrl={profile.avatar_url} size="lg" />
          <div className="flex flex-wrap gap-2">
            <Label htmlFor="avatar-input" className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              <Upload className="h-4 w-4" />
              {busyAvatar ? t('loading') : t('changeAvatar')}
            </Label>
            <input id="avatar-input" type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={busyAvatar} onChange={(e) => void uploadAvatar(e.target.files?.[0] ?? null)} />
            {profile.avatar_path && (
              <Button type="button" variant="outline" disabled={busyAvatar} onClick={() => void removeAvatar()}>
                <Trash2 className="h-4 w-4" />
                {t('removeAvatar')}
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{t('avatarFileError')}</p>
      </section>

      <form onSubmit={saveUsername} className="space-y-4 rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="text-lg font-bold">{t('editProfile')}</h2>
        <div className="space-y-1">
          <Label htmlFor="settings-username">{t('username')}</Label>
          <Input id="settings-username" required minLength={2} maxLength={50} value={username} onChange={(e) => setUsername(e.target.value)} />
          <p className="text-xs text-muted-foreground">{t('usernameHint')}</p>
        </div>
        <p className="text-xs text-muted-foreground">{t('email')}: {user.email} · {t('memberSince')}: {new Date(profile.created_at).toLocaleDateString(lang)}</p>
        <Button type="submit" disabled={busyProfile}>{busyProfile ? t('loading') : t('save')}</Button>
      </form>

      <CountrySettings />
      <TwoFactorSettings />
      <form onSubmit={savePassword} className="space-y-4 rounded-2xl bg-card p-6 ring-1 ring-border">
        <h2 className="flex items-center gap-2 text-lg font-bold"><KeyRound className="h-5 w-5 text-primary" />{t('changePassword')}</h2>
        <div className="space-y-1">
          <Label htmlFor="cur-pw">{t('currentPassword')}</Label>
          <PasswordInput id="cur-pw" required autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="new-pw">{t('newPassword')}</Label>
          <PasswordInput id="new-pw" required minLength={6} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </div>
        <Button type="submit" disabled={busyPw}>{busyPw ? t('loading') : t('changePassword')}</Button>
      </form>
    </div>
  );
}