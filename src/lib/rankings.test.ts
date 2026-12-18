import { expect, it } from 'vitest';
import { normalizeRankingPeriod } from './rankings';
it('supports daily, weekly and monthly rankings with all-time fallback', () => { expect(normalizeRankingPeriod('daily')).toBe('daily'); expect(normalizeRankingPeriod('weekly')).toBe('weekly'); expect(normalizeRankingPeriod('monthly')).toBe('monthly'); expect(normalizeRankingPeriod('unknown')).toBe('all'); });
