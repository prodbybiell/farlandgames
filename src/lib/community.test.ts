import { describe, expect, it } from 'vitest';
import { canCompleteTask, utcDay, secondsLeft, visibilityFields, visibilityOf } from './community';
describe('daily game tasks', () => {
  it('uses a UTC day rather than a visitor timezone', () => {
    expect(utcDay(new Date('2026-11-22T23:30:00-03:00'))).toBe('2026-11-23');
  });
  it('only allows completion on the assigned day', () => {
    const now = new Date('2026-11-22T12:00:00Z');
    expect(canCompleteTask('2026-11-22', false, now)).toBe(true);
    expect(canCompleteTask('2026-11-21', false, now)).toBe(false);
    expect(canCompleteTask('2026-11-23', false, now)).toBe(false);
  });
  it('does not offer a second completion', () => {
    expect(canCompleteTask('2026-11-22', true, new Date('2026-11-22T12:00:00Z'))).toBe(false);
  });
  it('keeps claims locked before the game has opened', () => {
    expect(secondsLeft(null, 30)).toBeNull();
  });
  it.each([30, 60, 120])('unlocks only after %i seconds', duration => {
    const start = '2026-11-25T09:00:00Z'; const timestamp = Date.parse(start);
    expect(secondsLeft(start, duration, timestamp)).toBe(duration);
    expect(secondsLeft(start, duration, timestamp + duration * 1000 - 1)).toBe(1);
    expect(secondsLeft(start, duration, timestamp + duration * 1000)).toBe(0);
  });
  it('keeps queued content unpublished', () => {
    expect(visibilityFields('next')).toEqual({ published: false, pending_update: true });
    expect(visibilityOf(visibilityFields('next'))).toBe('next');
  });
  it('publishes immediate content without queuing', () => {
    expect(visibilityFields('now')).toEqual({ published: true, pending_update: false });
  });
});
