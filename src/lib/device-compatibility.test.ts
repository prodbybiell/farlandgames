import { describe, expect, it } from 'vitest';
import { detectDevice, isCompatible, gameTabTitle } from './device-compatibility';
describe('device access', () => {
 it('blocks a PC-only game on a phone', () => expect(isCompatible(['PC'],detectDevice('Android Mobile'))).toBe(false));
 it('allows PC-only games on PCs', () => expect(isCompatible(['PC'],detectDevice('Windows NT'))).toBe(true));
 it('recognizes iPads including desktop mode', () => expect(detectDevice('Macintosh',5)).toBe('iPad'));
 it('keeps unrestricted games available', () => expect(isCompatible([], 'PlayStation')).toBe(true));
 it('uses configured tab title with emoji', () => expect(gameTabTitle('Game','Game 🏆 - Play now on FarlandGames')).toBe('Game 🏆 - Play now on FarlandGames'));
});
