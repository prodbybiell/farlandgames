import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/PasswordInput';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [
    { title: 'Nova palavra-passe — FarlandGames' },
    { name: 'description', content: 'Defina uma nova palavra-passe para a sua conta FarlandGames.' },
    { property: 'og:title', content: 'Nova palavra-passe — FarlandGames' },
    { property: 'og:description', content: 'Recupere o acesso à sua conta com segurança.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] }), component: ResetPassword,
});

function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (alive && event === 'PASSWORD_RECOVERY') { setValid(true); setReady(true); }
    });
    void supabase.auth.getSession().then(({ data: session }) => {
      if (alive) { if (recovery && session.session) setValid(true); setReady(true); }
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError('');
    if (password !== confirm) { setError('As palavras-passe não coincidem.'); return; }
    if (!valid) return;
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
    } catch { setError('Não foi possível alterar a palavra-passe. Peça um novo link ou confira os requisitos da senha.'); }
    finally { setBusy(false); }
  };
  return <section className="mx-auto mt-10 max-w-sm space-y-5 rounded-2xl bg-card p-8 ring-1 ring-border"><h1 className="text-2xl font-bold">Nova palavra-passe</h1>
    {!ready ? <p>Verificando link…</p> : done ? <><p role="status">Palavra-passe alterada.</p><Link to="/home" search={{}} className="text-primary underline">Continuar para os jogos</Link></> : !valid ? <><p role="alert">Este link é inválido ou expirou. Peça um novo link de recuperação.</p><Link to="/forgot-password" className="text-primary underline">Pedir novo link</Link></> : <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1"><Label htmlFor="new-password">Nova palavra-passe</Label><PasswordInput id="new-password" required minLength={6} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="confirm-password">Confirmar palavra-passe</Label><PasswordInput id="confirm-password" required minLength={6} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button disabled={busy} type="submit" className="w-full">{busy ? 'Salvando…' : 'Guardar nova palavra-passe'}</Button>
    </form>}
  </section>;
}