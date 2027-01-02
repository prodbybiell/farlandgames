import { useEffect } from 'react';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { useAuth } from '@/lib/auth';
export function OptionalAuthEntry() {
  const { ready, user } = useAuth();
  const path = useRouterState({ select: s => s.location.pathname });
  const navigate = useNavigate();
  useEffect(() => {
    if (!ready || user || path === '/auth' || path === '/privacy' || path === '/terms' || path.includes('reset-password') || path.startsWith('/embed/') || path.startsWith('/html/')) return;
    try { if (sessionStorage.getItem('fg-guest-entry') === 'yes') return; } catch { /* offer login when storage is unavailable */ }
    void navigate({ to: '/auth', replace: true });
  }, [ready, user, path, navigate]);
  if (!ready || user || path === '/auth') return null;
  return <p role="status" className="mb-4 rounded-lg border bg-card px-3 py-2 text-xs text-muted-foreground"><Link to="/auth" className="font-semibold text-primary">Inicia sessão</Link> para guardar o progresso compatível dos jogos, tempo de jogo, XP e recompensas. Sem conta, podes navegar e jogar.</p>;
}
