import { RectangleHorizontal, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCardFormat } from '@/lib/card-format';

export function CardFormatToggle() {
  const { format, setFormat } = useCardFormat();
  return (
    <div className="flex shrink-0 items-center rounded-full border bg-card p-0.5" role="group" aria-label="Formato dos cartões">
      <Button
        type="button"
        variant={format === 'square' ? 'default' : 'ghost'}
        size="icon"
        className="h-8 w-8 rounded-full"
        aria-label="Cartões quadrados"
        aria-pressed={format === 'square'}
        title="Cartões quadrados"
        onClick={() => setFormat('square')}
      >
        <Square className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant={format === 'video' ? 'default' : 'ghost'}
        size="icon"
        className="h-8 w-8 rounded-full"
        aria-label="Cartões retangulares"
        aria-pressed={format === 'video'}
        title="Cartões retangulares"
        onClick={() => setFormat('video')}
      >
        <RectangleHorizontal className="h-4 w-4" />
      </Button>
    </div>
  );
}
