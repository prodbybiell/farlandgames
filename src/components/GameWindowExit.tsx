import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Gamepad2, X } from 'lucide-react';
import { clampGameWindowPill, shouldSuppressWindowClose } from '@/lib/game-window';
import { usePrefs } from '@/lib/i18n';

type DragState = {
  pointerId: number;
  startY: number;
  startCenter: number;
  distance: number;
};

export function GameWindowExit({ title, thumbnailUrl, onExit }: { title: string; thumbnailUrl: string | null; onExit: () => void }) {
  const pillRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const [center, setCenter] = useState<number | null>(null);
  const { t } = usePrefs();

  useEffect(() => {
    const fitToViewport = () => {
      const height = pillRef.current?.getBoundingClientRect().height ?? 48;
      setCenter((current) => clampGameWindowPill(current ?? window.innerHeight / 2, window.innerHeight, height));
    };
    fitToViewport();
    window.addEventListener('resize', fitToViewport);
    return () => window.removeEventListener('resize', fitToViewport);
  }, []);

  const startDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startCenter: rect.top + rect.height / 2,
      distance: 0,
    };
    suppressClickRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    drag.distance = event.clientY - drag.startY;
    const height = pillRef.current?.getBoundingClientRect().height ?? 48;
    setCenter(clampGameWindowPill(drag.startCenter + drag.distance, window.innerHeight, height));
  };

  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    suppressClickRef.current = shouldSuppressWindowClose(drag.distance);
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    window.setTimeout(() => { suppressClickRef.current = false; }, 0);
  };

  return (
    <div
      ref={pillRef}
      className="fixed left-2 z-[90] flex touch-none select-none items-center gap-1 rounded-full border bg-background/95 p-1 shadow-lg backdrop-blur"
      style={{ top: center === null ? '50%' : center, transform: 'translateY(-50%)' }}
      aria-label={t('Fullscreen window controls')}
    >
      <button
        type="button"
        className="flex h-9 w-9 cursor-grab items-center justify-center overflow-hidden rounded-full bg-muted active:cursor-grabbing"
        aria-label={t('Drag game controls')}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(event) => {
          if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const height = pillRef.current?.getBoundingClientRect().height ?? 48;
          const current = center ?? window.innerHeight / 2;
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? window.innerHeight : current + (event.key === 'ArrowUp' ? -24 : 24);
          setCenter(clampGameWindowPill(next, window.innerHeight, height));
        }}
      >
        {thumbnailUrl ? <img src={thumbnailUrl} alt={title} width={36} height={36} draggable={false} className="h-full w-full object-cover" /> : <Gamepad2 className="h-5 w-5 text-primary" />}
      </button>
      <button
        type="button"
        className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t('Exit fullscreen window')}
        onClick={(event) => {
          if (suppressClickRef.current) {
            event.preventDefault();
            return;
          }
          onExit();
        }}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
