import { Gamepad2, Info, Keyboard, Lightbulb } from 'lucide-react';
import { usePrefs } from '@/lib/i18n';
import { catKey, gameCategories, type Game } from '@/lib/games';
import { gameDetailsFormFromRow } from '@/lib/game-details';

export function GameDetails({ game }: { game: Game }) {
  const { t, lang } = usePrefs();
  const details = gameDetailsFormFromRow(game);
  const missing = t('Not provided');
  const rows = [
    [t('Genre'), gameCategories(game).map((category) => t(catKey(category))).join(', ')],
    [t('Developer'), game.developer || game.author_name || missing],
    [t('Publisher'), game.publisher || missing],
    [t('Release Year'), game.release_year ?? missing],
    [t('Published Date'), new Date(game.created_at).toLocaleDateString(lang)],
    [t('Update'), game.update_version || missing],
    [t('Platform'), t('Browser / FarlandGames App')],
    [t('Multiplayer'), t(game.multiplayer ? 'Yes' : 'No')],
    [t('Mobile Support'), t(game.mobile_support ? 'Yes' : 'No')],
    [t('Difficulty'), game.difficulty || missing],
    [t('Game Modes'), game.game_modes || missing],
  ];
  const tips = game.pro_tips.split(/\r?\n/).map((tip) => tip.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean);
  const heading = 'flex items-center gap-3 text-2xl font-bold sm:text-3xl';
  const copy = 'whitespace-pre-line break-words text-base leading-8 text-muted-foreground sm:text-lg';

  return <div className="mt-10 space-y-8" data-testid="game-details">
    <section aria-labelledby="game-about" className="space-y-5">
      <h2 id="game-about" className={heading}>{t('About {title}', { title: game.title })}</h2>
      <p className={copy}>{game.description || missing}</p>
    </section>
    <section aria-labelledby="game-info" className="rounded-2xl border border-border/60 bg-card/40 p-5 sm:p-8">
      <h2 id="game-info" className="mb-6 flex items-center gap-3 text-lg font-bold uppercase tracking-wide"><Info className="h-6 w-6 shrink-0 text-primary" />{t('Game Info')}</h2>
      <dl className="space-y-4 text-base sm:text-lg">
        {rows.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-4">
          <dt className="min-w-0 text-muted-foreground">{label}</dt>
          <dd className={`min-w-0 break-words text-right ${label === t('Difficulty') ? 'text-cyan' : 'text-foreground'}`}>{value}</dd>
        </div>)}
      </dl>
    </section>
    <section aria-labelledby="game-how" className="space-y-5">
      <h2 id="game-how" className={heading}><Gamepad2 className="h-7 w-7 shrink-0 text-primary" />{t('How to Play {title}', { title: game.title })}</h2>
      <p className={copy}>{game.how_to_play || missing}</p>
    </section>
    <section aria-labelledby="game-controls" className="space-y-5 rounded-2xl border border-border/60 bg-card/40 p-5 sm:p-8">
      <h2 id="game-controls" className={heading}><Keyboard className="h-7 w-7 shrink-0 text-primary" />{t('Controls')}</h2>
      {details.controls.length ? <dl className="space-y-4 text-base sm:text-lg">{details.controls.map((control, index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-4">
        <dt className="min-w-0 break-words font-mono text-primary">{control.input}</dt><dd className="min-w-0 break-words text-right text-muted-foreground">{control.action}</dd>
      </div>)}</dl> : <p className={copy}>{missing}</p>}
    </section>
    <section aria-labelledby="game-tips" className="space-y-5">
      <h2 id="game-tips" className={heading}><Lightbulb className="h-7 w-7 shrink-0 text-primary" />{t('Pro Tips & Strategies')}</h2>
      {tips.length ? <ol className="space-y-4">{tips.map((tip, index) => <li key={index} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4"><span className="pt-1 text-lg font-bold text-primary">{index + 1}.</span><p className={copy}>{tip}</p></li>)}</ol> : <p className={copy}>{missing}</p>}
    </section>
  </div>;
}