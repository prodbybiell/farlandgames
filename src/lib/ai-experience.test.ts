import { describe, expect, it } from 'vitest';
import { prepareAiExperience } from './ai-experience';
describe('generated HTML experiences', () => {
  it('preserves a self-contained game and installs isolation before its code', () => {
    const html = prepareAiExperience('<!doctype html><html><head><script>console.log(1)</script></head><body><canvas></canvas></body></html>');
    expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<script>'));
    expect(html).toContain("connect-src 'none'");
    expect(html).toContain("form-action 'none'");
    expect(html).toContain('<canvas>');
  });
  it('rejects missing documents and oversized output', () => {
    expect(() => prepareAiExperience('<script>1</script>')).toThrow('completo');
    expect(() => prepareAiExperience('<html>'+ 'x'.repeat(200001)+'</html>')).toThrow('200 KB');
  });
});
