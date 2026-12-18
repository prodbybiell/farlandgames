import { RectangleHorizontal, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCardFormat } from '@/lib/card-format';
import { usePrefs } from '@/lib/i18n';

export function CardFormatToggle() {
  const { format, setFormat } = useCardFormat();
  const { t } = usePrefs();
  return (
    <div className="flex shrink-0 items-center rounded-full border bg-card p-0.5" role="group" aria-label={t('Card format')}>
      <Button
        type="button"
        variant={format === 'square' ? 'default' : 'ghost'}
        size="icon"
        className="h-8 w-8 rounded-full"
        aria-label={t('Square cards')}
        aria-pressed={format === 'square'}
        title={t('Square cards')}
        onClick={() => setFormat('square')}
      >
        <Square className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant={format === 'video' ? 'default' : 'ghost'}
        size="icon"
        className="h-8 w-8 rounded-full"
        aria-label={t('Rectangular cards')}
        aria-pressed={format === 'video'}
        title={t('Rectangular cards')}
        onClick={() => setFormat('video')}
      >
        <RectangleHorizontal className="h-4 w-4" />
      </Button>
    </div>
  );
}
