export const VOICE_RING_SECONDS = 45;
export const VOICE_STUN = 'stun:stun.l.google.com:19302';
export function isRingingCall(call: { status: string; created_at: string }, now = Date.now()) {
  return call.status === 'ringing' && now - Date.parse(call.created_at) < VOICE_RING_SECONDS * 1000;
}
export function formatCallTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60).toString().padStart(2, '0')}:${(safe % 60).toString().padStart(2, '0')}`;
}
export function clampCallPanel(x: number, y: number, width: number, height: number) {
  return { x: Math.max(8, Math.min(x, width - Math.min(320, width - 16) - 8)), y: Math.max(8, Math.min(y, height - 160)) };
}
