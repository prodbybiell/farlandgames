import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/html/$slug')({
  head: () => ({
    meta: [
      { title: 'Jogo em tela cheia — FarlandGames' },
      { name: 'description', content: 'Jogue este título em tela cheia através do FarlandGames.' },
      { property: 'og:title', content: 'Jogo em tela cheia — FarlandGames' },
      { property: 'og:description', content: 'Jogue este título em tela cheia através do FarlandGames.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: HtmlGame,
});

function HtmlGame() {
  const { slug } = Route.useParams();
  return (
    <div className="fixed inset-0 bg-background">
      <iframe
        title="Jogo FarlandGames em tela cheia"
        src={`/embed/${encodeURIComponent(slug)}`}
        className="h-full w-full border-0"
        allow="autoplay; fullscreen; gamepad"
        allowFullScreen
      />
    </div>
  );
}
