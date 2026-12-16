export const GAME_DEVICES = ['Celular', 'PC', 'PlayStation', 'iPad', 'Xbox', 'Nintendo Switch', 'Tablet', 'Mac'] as const;

export function gameHtmlUrl(slug: string) {
  return `https://farlandgames.lovable.app/html/${encodeURIComponent(slug)}`;
}

export function gameEmbedUrl(slug: string) {
  return `https://farlandgames.lovable.app/embed/${encodeURIComponent(slug)}`;
}

export function extractEmbedUrl(value: string): string | null {
  const input = value.trim();
  const source = input.startsWith('<') ? /<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i.exec(input)?.[1] : input;
  if (!source) return null;
  try {
    const url = new URL(source.replace(/&amp;/g, '&'));
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

export function normalizeDevices(values: string[]) {
  return [...new Set(values)].filter(value => (GAME_DEVICES as readonly string[]).includes(value));
}