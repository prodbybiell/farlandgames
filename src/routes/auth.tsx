import { useEffect } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useAuth } from '@/lib/auth';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthForm } from '@/components/AuthForm';

export const Route = createFileRoute('/auth')({
  head: () => ({
    meta: [
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { title: 'Log in — FarlandGames' },
      { name: 'description', content: 'Log in or create your FarlandGames account.' },
      { property: 'og:title', content: 'Log in — FarlandGames' },
      { property: 'og:description', content: 'Log in or create your FarlandGames account.' },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && user) void navigate({ to: '/home', search: {}, replace: true });
  }, [ready, user, navigate]);

  return <div className="mx-auto mt-10 max-w-sm rounded-2xl bg-card p-8 ring-1 ring-border"><AuthForm /><Button variant="ghost" className="mt-4 w-full" onClick={() => { try { sessionStorage.setItem('fg-guest-entry', 'yes'); } catch { /* unavailable storage */ } void navigate({ to: '/home', search: {}, replace: true }); }}><ArrowLeft />Continuar para o site</Button></div>;
}
