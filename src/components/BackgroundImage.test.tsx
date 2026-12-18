import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackgroundImage } from './BackgroundImage';

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  auth: { user: { id: 'viewer' }, role: 'admin', activeBan: null },
}));
vi.mock('@/lib/auth', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { storage: { from: () => ({ download: mocks.download }) } },
}));

describe('background access with the current session', () => {
  beforeEach(() => {
    mocks.auth.role = 'admin';
    mocks.download.mockReset();
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:local-image'), revokeObjectURL: vi.fn() });
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('renders only a local image and releases it on unmount', async () => {
    mocks.download.mockResolvedValue({ data: new Blob(['image']), error: null });
    const view = render(<BackgroundImage path="restricted.png" alt="Background" />);
    await waitFor(() => expect(screen.getByRole('img', { name: 'Background' })).toHaveAttribute('src', 'blob:local-image'));
    expect(mocks.download).toHaveBeenCalledWith('restricted.png', {}, { cache: 'no-store' });
    view.unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local-image');
  });

  it('rechecks access after a role change and removes a denied image', async () => {
    mocks.download.mockResolvedValueOnce({ data: new Blob(['image']), error: null });
    const view = render(<BackgroundImage path="restricted.png" alt="Background" />);
    await screen.findByRole('img', { name: 'Background' });
    mocks.download.mockResolvedValueOnce({ data: null, error: new Error('Denied') });
    mocks.auth.role = 'user';
    view.rerender(<BackgroundImage path="restricted.png" alt="Background" />);
    await waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('img', { name: 'Background' })).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local-image');
  });

  it('does not restore a late download after unmount', async () => {
    let finish: ((value: { data: Blob; error: null }) => void) | undefined;
    mocks.download.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const view = render(<BackgroundImage path="restricted.png" alt="Background" />);
    view.unmount();
    await act(async () => { finish?.({ data: new Blob(['image']), error: null }); });
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});