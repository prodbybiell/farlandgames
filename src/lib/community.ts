export function utcDay(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
export function canCompleteTask(taskDay: string, completed: boolean, date = new Date()) {
  return taskDay === utcDay(date) && !completed;
}
export type Visibility = 'now' | 'next' | 'hidden';
export function visibilityFields(v: Visibility) {
  return { published: v === 'now', pending_update: v === 'next' };
}
export function visibilityOf(row: { published: boolean; pending_update: boolean }): Visibility {
  return row.pending_update ? 'next' : row.published ? 'now' : 'hidden';
}
export function secondsLeft(startedAt: string | null | undefined, minSeconds: number, now = Date.now()) {
  if (!startedAt) return null;
  return Math.max(0, Math.ceil((new Date(startedAt).getTime() + minSeconds * 1000 - now) / 1000));
}
