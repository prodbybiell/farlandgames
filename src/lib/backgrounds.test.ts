import { describe, expect, it } from 'vitest';
import { availableBackgrounds, resolveBackground } from './backgrounds';

const published = { id: 'published', name: 'Published', image_path: 'one.png', published: true, admin_only: false, url: 'https://example.test/one.png' };
const hidden = { ...published, id: 'hidden', published: false };
describe('published admin backgrounds', () => {
  it('offers only backgrounds published by the admin', () => {
    expect(availableBackgrounds([published, hidden])).toEqual([published]);
  });
  it('falls back to the default when the chosen background is unpublished or deleted', () => {
    expect(resolveBackground([published, hidden], 'hidden')).toBeNull();
    expect(resolveBackground([published], 'deleted')).toBeNull();
    expect(resolveBackground([published], 'published')).toEqual(published);
  });
});