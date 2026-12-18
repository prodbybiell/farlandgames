import { describe, expect, it } from 'vitest';
import { normalizeCardFormat } from './card-format';

describe('card format preference', () => {
  it('defaults to square and restores only supported values', () => {
    expect(normalizeCardFormat(null)).toBe('square');
    expect(normalizeCardFormat('square')).toBe('square');
    expect(normalizeCardFormat('video')).toBe('video');
    expect(normalizeCardFormat('other')).toBe('square');
  });
});
