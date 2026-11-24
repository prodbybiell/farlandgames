import { describe, expect, it } from 'vitest';
import { canCompleteTask, utcDay } from './community';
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
});
