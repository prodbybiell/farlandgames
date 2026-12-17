export function detectDevice(ua: string, touchPoints = 0): string {
  if (/PlayStation/i.test(ua)) return 'PlayStation';
  if (/Xbox/i.test(ua)) return 'Xbox';
  if (/Nintendo/i.test(ua)) return 'Nintendo Switch';
  if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) return 'iPad';
  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return 'Tablet';
  if (/iPhone|Android.*Mobile|Windows Phone/i.test(ua)) return 'Celular';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  return 'PC';
}
export function isCompatible(devices: string[], device: string) { return devices.length === 0 || devices.includes(device); }
export function gameTabTitle(name: string, custom?: string | null) { return custom?.trim() || `${name} 🎮 - Play now on FarlandGames`; }
