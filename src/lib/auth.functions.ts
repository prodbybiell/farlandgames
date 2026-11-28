import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

export const signInWithIdentifier = createServerFn({ method: 'POST' })
  .inputValidator((input: { identifier: string; password: string }) => {
    const identifier = String(input?.identifier ?? '').trim();
    const password = String(input?.password ?? '');
    if (!identifier || !password) throw new Error('Missing credentials');
    if (identifier.length > 120 || password.length > 200) throw new Error('Invalid credentials');
    return { identifier, password };
  })
  .handler(async ({ data }) => {
    const url = process.env['SUPABASE_URL'];
    const pubKey = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !pubKey) {
      return { ok: false as const, error: 'auth_unavailable' };
    }

    let email = data.identifier;
    if (!email.includes('@')) {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('user_id')
        .ilike('username', data.identifier)
        .maybeSingle();

      if (!profile?.user_id) {
        return { ok: false as const, error: 'invalid_credentials' };
      }
      const { data: userRes, error: userErr } = await supabaseAdmin.auth.admin.getUserById(profile.user_id);
      if (userErr || !userRes?.user?.email) {
        return { ok: false as const, error: 'invalid_credentials' };
      }
      email = userRes.user.email;
    }

    const pubClient = createClient<Database>(url, pubKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (pubKey.startsWith('sb_') && h.get('Authorization') === `Bearer ${pubKey}`) {
            h.delete('Authorization');
          }
          h.set('apikey', pubKey);
          return fetch(input, { ...init, headers: h });
        },
      },
    });

    const { data: authData, error } = await pubClient.auth.signInWithPassword({ email, password: data.password });
    if (error || !authData.session) {
      return { ok: false as const, error: 'invalid_credentials' };
    }

    return {
      ok: true as const,
      access_token: authData.session.access_token,
      refresh_token: authData.session.refresh_token,
    };
  });