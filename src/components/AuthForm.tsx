import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { usePrefs } from '@/lib/i18n';
import { validateUsername } from '@/lib/roles';
import { signInWithIdentifier } from '@/lib/auth.functions';
import { SocialAuthButtons } from '@/components/SocialAuthButtons';
import { PasswordInput } from '@/components/PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function AuthForm({ onSuccess, referralCode, initialMode = 'login' }: { onSuccess?: (() => void) | undefined; referralCode?: string; initialMode?: 'login' | 'signup' }) {
  const { t } = usePrefs();
  const navigate = useNavigate();
  const signInServer = useServerFn(signInWithIdentifier);
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const complete = () => {
    if (onSuccess) onSuccess();
    else void navigate({ to: '/home', search: {} });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') {
        const id = identifier.trim();
        if (id.includes('@')) {
          const { error } = await supabase.auth.signInWithPassword({ email: id, password });
          if (error) toast.error(t('invalidCredentials'));
          else complete();
        } else {
          const result = await signInServer({ data: { identifier: id, password } });
          if (!result.ok) {
            toast.error(t('invalidCredentials'));
          } else {
            const { error } = await supabase.auth.setSession({ access_token: result.access_token, refresh_token: result.refresh_token });
            if (error) toast.error(error.message);
            else complete();
          }
        }
      } else {
        const check = validateUsername(username);
        if (!check.ok) {
          toast.error(t('usernameInvalid'));
          return;
        }
        const { data: available, error: availableError } = await supabase.rpc('is_username_available', { _username: check.value });
        if (availableError) {
          toast.error(availableError.message);
          return;
        }
        if (!available) {
          toast.error(t('usernameTaken'));
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin, data: { username: check.value, ...(referralCode ? { referral_code: referralCode } : {}) } },
        });
        if (error) toast.error(error.message);
        else if (data.session) complete();
        else toast.success(t('checkEmail'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">{mode === 'login' ? t('login') : t('signup')}</h1>
      {!referralCode && <SocialAuthButtons disabled={busy} onSuccess={complete} />}
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /><span>{t('orContinueWith')}</span><span className="h-px flex-1 bg-border" /></div>
      <form onSubmit={submit} className="space-y-4">
        {mode === 'login' ? (
          <div className="space-y-1"><Label htmlFor="auth-identifier">{t('usernameOrEmail')}</Label><Input id="auth-identifier" required maxLength={120} autoComplete="username" value={identifier} onChange={event => setIdentifier(event.target.value)} /></div>
        ) : (
          <>
            <div className="space-y-1"><Label htmlFor="auth-username">{t('username')}</Label><Input id="auth-username" required minLength={2} maxLength={50} autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} /><p className="text-xs text-muted-foreground">{t('usernameHint')}</p></div>
            <div className="space-y-1"><Label htmlFor="auth-email">{t('email')}</Label><Input id="auth-email" type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} /></div>
          </>
        )}
        <div className="space-y-1"><Label htmlFor="auth-password">{t('password')}</Label><PasswordInput id="auth-password" required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={event => setPassword(event.target.value)} /></div>
        <Button type="submit" className="w-full" disabled={busy}>{mode === 'login' ? t('login') : t('signup')}</Button>
      </form>
      {mode === 'login' && <Link to="/forgot-password" className="mt-4 block text-sm text-primary underline">Esqueceu-se da sua palavra-passe?</Link>}
      <button type="button" onClick={() => setMode(current => current === 'login' ? 'signup' : 'login')} className="mt-4 text-sm text-cyan hover:underline">{mode === 'login' ? t('noAccount') : t('haveAccount')}</button>
    </div>
  );
}
