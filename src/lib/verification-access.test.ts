import { describe, expect, it } from 'vitest';

// Integration check: use only the publishable key, never a privileged session.
const url = process.env['SUPABASE_URL'];
const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
describe.skipIf(!url || !key)('verification assignment privacy', () => {
  it('does not return assignment details to anonymous visitors', async () => {
    if (!url || !key) throw new Error('Integration environment unavailable');
    const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/user_verifications?select=user_id,assigned_by,assigned_at`, {
      headers: { apikey: key },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
  });
});