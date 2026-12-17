import { expect,it } from 'vitest';
import {formatPlaytime,clampRankLimit} from './player-stats';
it('shows time beneath games in hours and minutes',()=>expect(formatPlaytime(3660)).toBe('1h 1min'));
it('caps ranks at 100',()=>expect(clampRankLimit(101)).toBe(100));
