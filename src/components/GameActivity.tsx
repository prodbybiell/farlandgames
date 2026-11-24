import { useEffect, useState } from 'react';
import { Eye, Users } from 'lucide-react';
import { usePrefs } from '@/lib/i18n';
import { illustrativeCounts } from '@/lib/submissions';

const samples = new Map<string, ReturnType<typeof illustrativeCounts>>();

export function GameActivity({ id, players, visits }: { id: string; players: number; visits: number }) {
  const { t } = usePrefs();
  const [sample, setSample] = useState<ReturnType<typeof illustrativeCounts> | null>(null);
  useEffect(() => {
    const value = samples.get(id) ?? illustrativeCounts();
    samples.set(id, value);
    setSample(value);
  }, [id]);
  return <div className="space-y-1 text-xs text-muted-foreground">
    {sample && <>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{sample.players.toLocaleString()} {t('players')}</span>
        <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{sample.visits.toLocaleString()} {t('visits')}</span>
      </div>
      <p>{t('illustrative')}</p>
    </>}
    <p className="break-words">{t('actualActivity')}: {players.toLocaleString()} {t('players')} · {visits.toLocaleString()} {t('visits')}</p>
  </div>;
}