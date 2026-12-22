export const MAX_EXPERIENCE_BYTES = 200_000;
export function prepareAiExperience(html: string): string {
  if (!html.trim() || new TextEncoder().encode(html).length > MAX_EXPERIENCE_BYTES) throw new Error('O HTML deve ter conteúdo e no máximo 200 KB.');
  if (!/<html[\s>]/i.test(html) || !/<\/html\s*>/i.test(html)) throw new Error('Envie um documento HTML completo.');
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`;
  // Prepend policy before any author scripts. The player's sandbox separately isolates the document's origin.
  return html.replace(/<html([^>]*)>/i, `<html$1><head>${policy}</head>`);
}
