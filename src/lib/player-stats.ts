export function formatPlaytime(seconds: number) { const minutes=Math.floor(Math.max(0,seconds)/60);return `${Math.floor(minutes/60)}h ${minutes%60}min`; }
export function clampRankLimit(value: number) { return Math.max(1,Math.min(100,Math.floor(value))); }
