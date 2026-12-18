export const GAME_WINDOW_DRAG_THRESHOLD = 5;

export function clampGameWindowPill(center: number, viewportHeight: number, pillHeight: number): number {
  const margin = 8;
  const halfHeight = Math.max(0, pillHeight / 2);
  const minimum = Math.min(viewportHeight / 2, halfHeight + margin);
  const maximum = Math.max(minimum, viewportHeight - halfHeight - margin);
  return Math.min(maximum, Math.max(minimum, center));
}

export function shouldSuppressWindowClose(distance: number): boolean {
  return Math.abs(distance) > GAME_WINDOW_DRAG_THRESHOLD;
}
