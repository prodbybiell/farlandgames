import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/forgot-password')({
  head: () => ({ meta: [
    { title: 'Recuperar palavra-passe — FarlandGames' },
    { name: 'description', content: 'Receba um link para recuperar a sua conta FarlandGames.' },
    { property: 'og:title', content: 'Recuperar palavra-passe — FarlandGames' },
    { property: 'og:description', content: 'Recupere o acesso à sua conta FarlandGames.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const result = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      if (result.error) throw result.error;
      setSent(true);
    } catch { setError('Não foi possível enviar o link agora. Tente novamente mais tarde.'); }
    finally { setBusy(false); }
  };
  return <section className="mx-auto mt-10 max-w-sm space-y-5 rounded-2xl bg-card p-8 ring-1 ring-border">
    <h1 className="text-2xl font-bold">Recuperar palavra-passe</h1>
    {sent ? <p role="status">Se existir uma conta com este email, receberá um link para definir uma nova palavra-passe. Verifique também o spam.</p> : <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted-foreground">Introduza o email usado no cadastro, mesmo que entre com nome de utilizador.</p>
      <div className="space-y-1"><Label htmlFor="recovery-email">Email da conta</Label><Input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Enviando…' : 'Enviar link de recuperação'}</Button>
    </form>}
    <Link to="/auth" className="block text-sm text-primary underline">Voltar ao login</Link>
  </section>;
}