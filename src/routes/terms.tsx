import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
export const Route = createFileRoute('/terms')({
  head: () => ({ meta: [ { title: 'Termos de uso — FarlandGames' }, { name: 'description', content: 'Regras de utilização de jogos e comunidade FarlandGames.' }, { property: 'og:title', content: 'Termos de uso — FarlandGames' }, { property: 'og:description', content: 'Regras para jogos, contas e comunidade FarlandGames.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' } ] }), component: Terms,
});
function Terms() {
  const [accepted, setAccepted] = useState(false);
  useEffect(() => { try { setAccepted(localStorage.getItem('fg-terms-version') === '2027-01-02'); } catch { /* Allow reading even without storage. */ } }, []);
  return <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border bg-card p-5 sm:p-8">
    <h1 className="text-3xl font-bold">Termos de uso</h1><p className="text-sm text-muted-foreground">Versão de 2 de janeiro de 2027.</p>
    <section className="space-y-2"><h2 className="text-xl font-bold">Jogos e conta</h2><p>Pode jogar como visitante. Tempo, XP e recompensas ligados à conta exigem sessão iniciada. Guardar progresso depende do suporte de cada jogo; não garantimos a recuperação de dados apagados nem de progresso de serviços externos. Proteja a sua conta e não partilhe credenciais.</p></section>
    <section className="space-y-2"><h2 className="text-xl font-bold">Comunidade e conteúdo</h2><p>Não publique conteúdo ilegal, ofensivo, fraudulento ou que viole direitos de outras pessoas. Não assedie jogadores, contorne bloqueios nem explore falhas para obter recompensas. A moderação pode remover conteúdo e restringir contas segundo as regras da comunidade. Só envie jogos e recursos para os quais tem autorização.</p></section>
    <section className="space-y-2"><h2 className="text-xl font-bold">Serviços externos e preferências</h2><p>Jogos externos, lojas e métodos externos de autenticação têm condições próprias. As personalizações pessoais e fontes importadas só afetam este dispositivo. Apenas importe fontes que tenha direito a usar.</p></section>
    <p>Leia a <Link to="/privacy" className="text-primary underline">política de privacidade</Link>. Aceitar estes termos é separado da escolha de cookies: pode rejeitar estatísticas opcionais.</p>
    <Button onClick={() => { try { localStorage.setItem('fg-terms-version', '2027-01-02'); setAccepted(true); toast.success('Aceitação guardada neste dispositivo.'); } catch { toast.error('Não foi possível salvar a aceitação neste dispositivo.'); } }}>Li a privacidade e aceito os termos</Button>
    {accepted && <p role="status" className="text-sm text-muted-foreground">Termos aceites neste dispositivo. Este registo não é uma assinatura nem um comprovativo ligado à conta.</p>}
  </article>;
}
