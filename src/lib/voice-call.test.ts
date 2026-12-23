import { describe, expect, it } from 'vitest';
import { VOICE_STUN, clampCallPanel, formatCallTime, isRingingCall } from './voice-call';
describe('voice calls', () => {
  it('uses the requested free Google STUN', () => expect(VOICE_STUN).toBe('stun:stun.l.google.com:19302'));
  it('expires unanswered calls after 45 seconds', () => { const c = { status: 'ringing', created_at: new Date(0).toISOString() }; expect(isRingingCall(c, 44000)).toBe(true); expect(isRingingCall(c, 45000)).toBe(false); expect(isRingingCall({ ...c, status: 'ended' }, 1000)).toBe(false); });
  it('formats elapsed time', () => { expect(formatCallTime(125)).toBe('02:05'); expect(formatCallTime(-1)).toBe('00:00'); });
  it('keeps the draggable panel on screen', () => { expect(clampCallPanel(-20, -10, 384, 706)).toEqual({ x: 8, y: 8 }); expect(clampCallPanel(999, 999, 384, 706)).toEqual({ x: 56, y: 546 }); });
});
