export function normalizeStoreLink(value: string, store: 'play' | 'apple'): string {
  if (!value.trim()) return '';
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error('Insira um link válido da loja.'); }
  const valid = url.protocol === 'https:' && !url.username && !url.password && !url.port && (store === 'play'
    ? url.hostname === 'play.google.com' && url.pathname === '/store/apps/details' && !!url.searchParams.get('id')
    : url.hostname === 'apps.apple.com' && /\/id\d+(?:\/|$)/.test(url.pathname));
  if (!valid) throw new Error(store === 'play' ? 'Use o link do aplicativo na Google Play.' : 'Use o link do aplicativo na App Store.');
  return url.href;
}
