-- 1. Role rank helper
CREATE OR REPLACE FUNCTION public.role_rank(_role public.app_role)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE _role
    WHEN 'owner' THEN 4
    WHEN 'admin' THEN 3
    WHEN 'mod' THEN 2
    ELSE 1
  END
$$;

-- 2. User bans table
CREATE TABLE public.user_bans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  reason text NOT NULL,
  duration_key text NOT NULL CHECK (duration_key IN ('1h', '24h', '3d', '7d', '14d', '30d', 'permanent')),
  banned_by uuid NOT NULL,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid,
  revoke_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_bans TO authenticated;
GRANT ALL ON public.user_bans TO service_role;
ALTER TABLE public.user_bans ENABLE ROW LEVEL SECURITY;
CREATE INDEX user_bans_user_starts_idx ON public.user_bans (user_id, starts_at DESC);
CREATE INDEX user_bans_active_idx ON public.user_bans (user_id, expires_at) WHERE revoked_at IS NULL;

-- 3. Active ban check helper (automatic expiration via expires_at > now())
CREATE OR REPLACE FUNCTION public.is_user_banned(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_bans
      WHERE user_id = _user_id
        AND revoked_at IS NULL
        AND (expires_at IS NULL OR expires_at > now())
    )
  END
$$;
GRANT EXECUTE ON FUNCTION public.is_user_banned(uuid) TO anon, authenticated, service_role;

-- 4. Update has_role to support hierarchy (owner >= admin >= mod >= user) and block banned mod/admin
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    WHEN NOT (_user_id = auth.uid() OR auth.role() = 'service_role') THEN false
    WHEN _role IN ('mod', 'admin') AND public.is_user_banned(_user_id) THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = _user_id
        AND public.role_rank(ur.role) >= public.role_rank(_role)
    )
  END
$$;

-- User bans RLS policies
CREATE POLICY "Users and staff read bans"
ON public.user_bans FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'mod')));

-- 5. Moderation audit logs table
CREATE TABLE public.moderation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  action text NOT NULL,
  target_user_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.moderation_logs TO authenticated;
GRANT ALL ON public.moderation_logs TO service_role;
ALTER TABLE public.moderation_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX moderation_logs_created_idx ON public.moderation_logs (created_at DESC);
CREATE INDEX moderation_logs_target_idx ON public.moderation_logs (target_user_id, created_at DESC);

CREATE POLICY "Staff read moderation logs"
ON public.moderation_logs FOR SELECT TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'mod')));

-- 6. Role visual customization table
CREATE TABLE public.role_configs (
  role public.app_role PRIMARY KEY,
  label text NOT NULL,
  color text NOT NULL,
  badge_bg text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.role_configs TO anon, authenticated;
GRANT ALL ON public.role_configs TO service_role;
ALTER TABLE public.role_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone reads role configs"
ON public.role_configs FOR SELECT TO anon, authenticated
USING (true);

INSERT INTO public.role_configs (role, label, color, badge_bg) VALUES
  ('user', 'Utilizador', '#cbd5e1', '#334155'),
  ('mod', 'MOD', '#34d399', '#064e3b'),
  ('admin', 'ADMIN', '#60a5fa', '#1e3a8a'),
  ('owner', 'OWNER', '#fbbf24', '#78350f')
ON CONFLICT (role) DO NOTHING;

-- 7. Profiles table (unique username 2-50 chars, custom avatar)
CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL,
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX profiles_username_lower_uidx ON public.profiles (lower(username));

CREATE OR REPLACE FUNCTION public.guard_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  NEW.username := btrim(COALESCE(NEW.username, ''));
  IF char_length(NEW.username) < 2 OR char_length(NEW.username) > 50 THEN
    RAISE EXCEPTION 'Username must be between 2 and 50 characters';
  END IF;
  IF NEW.username ~ '[\x00-\x1F\x7F/\\]' THEN
    RAISE EXCEPTION 'Username contains invalid characters';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF auth.role() <> 'service_role' AND public.is_user_banned(auth.uid()) THEN
      RAISE EXCEPTION 'Account is banned';
    END IF;
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'User ID cannot change';
    END IF;
    NEW.created_at := OLD.created_at;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END
$$;

CREATE TRIGGER trg_guard_profile
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile();

CREATE POLICY "Anyone reads profiles"
ON public.profiles FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Users insert own profile"
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

CREATE POLICY "Users update own profile"
ON public.profiles FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))))
WITH CHECK (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

-- Backfill profiles for any existing auth.users
INSERT INTO public.profiles (user_id, username, created_at)
SELECT u.id,
  COALESCE(NULLIF(left(regexp_replace(split_part(COALESCE(u.email, 'player'), '@', 1), '[^A-Za-z0-9._-]', '', 'g'), 30), ''), 'player') || '_' || left(u.id::text, 6),
  u.created_at
FROM auth.users u
ON CONFLICT (user_id) DO NOTHING;

-- Update auth.users signup trigger to assign plain 'user' role and create profile
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _meta_name text := btrim(COALESCE(NEW.raw_user_meta_data->>'username', ''));
  _final_name text;
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;

  IF _meta_name <> '' THEN
    IF char_length(_meta_name) < 2 OR char_length(_meta_name) > 50 OR _meta_name ~ '[\x00-\x1F\x7F/\\]' THEN
      RAISE EXCEPTION 'Invalid username';
    END IF;
    IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = lower(_meta_name)) THEN
      RAISE EXCEPTION 'Username already taken';
    END IF;
    _final_name := _meta_name;
  ELSE
    _final_name := COALESCE(NULLIF(left(regexp_replace(split_part(COALESCE(NEW.email, 'player'), '@', 1), '[^A-Za-z0-9._-]', '', 'g'), 30), ''), 'player') || '_' || left(NEW.id::text, 6);
  END IF;

  INSERT INTO public.profiles (user_id, username, created_at)
  VALUES (NEW.id, _final_name, COALESCE(NEW.created_at, now()))
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END
$$;

-- 8. Game favorites table
CREATE TABLE public.game_favorites (
  user_id uuid NOT NULL,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_id)
);
GRANT SELECT, INSERT, DELETE ON public.game_favorites TO authenticated;
GRANT ALL ON public.game_favorites TO service_role;
ALTER TABLE public.game_favorites ENABLE ROW LEVEL SECURITY;
CREATE INDEX game_favorites_user_created_idx ON public.game_favorites (user_id, created_at DESC);
CREATE INDEX game_favorites_game_idx ON public.game_favorites (game_id);

CREATE POLICY "Users read own favorites"
ON public.game_favorites FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

CREATE POLICY "Users insert own favorites"
ON public.game_favorites FOR INSERT TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

CREATE POLICY "Users delete own favorites"
ON public.game_favorites FOR DELETE TO authenticated
USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

-- 9. Storage policies for avatars bucket
CREATE POLICY "Anyone reads avatars"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'avatars');

CREATE POLICY "Users upload own avatar"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND NOT (SELECT public.is_user_banned((SELECT auth.uid())))
);

CREATE POLICY "Users update own avatar"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND NOT (SELECT public.is_user_banned((SELECT auth.uid())))
)
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND NOT (SELECT public.is_user_banned((SELECT auth.uid())))
);

CREATE POLICY "Users delete own avatar"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND NOT (SELECT public.is_user_banned((SELECT auth.uid())))
);

-- 10. Harden existing RLS policies & triggers to enforce bans and allow MOD chat deletion
CREATE OR REPLACE FUNCTION public.guard_chat_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _uname text;
BEGIN
  IF auth.uid() IS NULL OR NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Sign in to send messages';
  END IF;
  IF public.is_user_banned(auth.uid()) THEN
    RAISE EXCEPTION 'Account is banned';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 0));
  IF EXISTS (SELECT 1 FROM public.chat_messages WHERE user_id = NEW.user_id AND created_at > now() - interval '3 seconds') THEN
    RAISE EXCEPTION 'Wait a few seconds before sending again';
  END IF;
  SELECT username INTO _uname FROM public.profiles WHERE user_id = NEW.user_id;
  IF _uname IS NOT NULL THEN
    NEW.author_name := _uname;
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END
$$;

ALTER POLICY "Members read chat" ON public.chat_messages
  USING (NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Members send own messages" ON public.chat_messages
  WITH CHECK (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Authors and admins delete chat" ON public.chat_messages
  USING (
    (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))))
    OR (SELECT public.has_role((SELECT auth.uid()), 'mod'))
  );

ALTER POLICY "Anyone reads published games" ON public.games
  USING (
    ((SELECT auth.uid()) IS NULL OR NOT (SELECT public.is_user_banned((SELECT auth.uid()))))
    AND ((published AND (NOT pending_update)) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  );

ALTER POLICY "Read daily tasks" ON public.daily_tasks
  USING (
    ((SELECT auth.uid()) IS NULL OR NOT (SELECT public.is_user_banned((SELECT auth.uid()))))
    AND (
      ((NOT pending_update) AND (EXISTS (SELECT 1 FROM public.games g WHERE g.id = daily_tasks.game_id AND g.published AND NOT g.pending_update)))
      OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
    )
  );

ALTER POLICY "Own purchases" ON public.game_purchases
  USING ((SELECT auth.uid()) = user_id AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Own history select" ON public.recently_played
  USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Own history insert" ON public.recently_played
  WITH CHECK (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Own history update" ON public.recently_played
  USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))))
  WITH CHECK (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Own history delete" ON public.recently_played
  USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Owners and admins read submissions" ON public.game_submissions
  USING (
    NOT (SELECT public.is_user_banned((SELECT auth.uid())))
    AND (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  );

ALTER POLICY "Owners submit pending games" ON public.game_submissions
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'pending'::text
    AND game_id IS NULL
    AND NOT (SELECT public.is_user_banned((SELECT auth.uid())))
  );

ALTER POLICY "Owners and admins update submissions" ON public.game_submissions
  USING (
    NOT (SELECT public.is_user_banned((SELECT auth.uid())))
    AND (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  )
  WITH CHECK (
    NOT (SELECT public.is_user_banned((SELECT auth.uid())))
    AND (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  );

ALTER POLICY "Owners and admins delete submissions" ON public.game_submissions
  USING (
    NOT (SELECT public.is_user_banned((SELECT auth.uid())))
    AND (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin')))
  );

ALTER POLICY "Read own completions" ON public.task_completions
  USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

ALTER POLICY "Read own sessions" ON public.task_sessions
  USING (user_id = (SELECT auth.uid()) AND NOT (SELECT public.is_user_banned((SELECT auth.uid()))));

-- Update existing RPCs to block banned users & audit admin actions
CREATE OR REPLACE FUNCTION public.purchase_game(_game_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _uid uuid := auth.uid(); _cost integer; _bal integer;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF public.is_user_banned(_uid) THEN RAISE EXCEPTION 'account_banned'; END IF;
  SELECT CEIL(COALESCE(price,0))::int INTO _cost FROM games WHERE id=_game_id AND is_paid AND published AND NOT pending_update;
  IF _cost IS NULL THEN RAISE EXCEPTION 'game_not_for_sale'; END IF;
  INSERT INTO farcoin_balances(user_id, balance) VALUES (_uid, 0) ON CONFLICT (user_id) DO NOTHING;
  SELECT balance INTO _bal FROM farcoin_balances WHERE user_id=_uid FOR UPDATE;
  IF EXISTS (SELECT 1 FROM game_purchases WHERE user_id=_uid AND game_id=_game_id) THEN RETURN _bal; END IF;
  IF _bal < _cost THEN RAISE EXCEPTION 'not_enough_farcoins'; END IF;
  UPDATE farcoin_balances SET balance = balance - _cost WHERE user_id=_uid RETURNING balance INTO _bal;
  INSERT INTO game_purchases(user_id, game_id, price) VALUES (_uid, _game_id, _cost);
  RETURN _bal;
END $$;

CREATE OR REPLACE FUNCTION public.start_task_session(_task_id uuid)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE _at timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF public.is_user_banned(auth.uid()) THEN RAISE EXCEPTION 'account_banned'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.daily_tasks t JOIN public.games g ON g.id = t.game_id
    WHERE t.id = _task_id AND NOT t.pending_update AND g.published AND t.task_date = (now() AT TIME ZONE 'UTC')::date) THEN
    RAISE EXCEPTION 'Task not available today'; END IF;
  INSERT INTO public.task_sessions (user_id, task_id, started_at) VALUES (auth.uid(), _task_id, now())
  ON CONFLICT (user_id, task_id) DO UPDATE SET started_at = now()
  RETURNING started_at INTO _at;
  RETURN _at;
END $$;

CREATE OR REPLACE FUNCTION public.claim_task_reward(_task_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE _t public.daily_tasks; _start timestamptz; _bal integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF public.is_user_banned(auth.uid()) THEN RAISE EXCEPTION 'account_banned'; END IF;
  SELECT t.* INTO _t FROM public.daily_tasks t JOIN public.games g ON g.id = t.game_id
    WHERE t.id = _task_id AND NOT t.pending_update AND g.published AND t.task_date = (now() AT TIME ZONE 'UTC')::date;
  IF NOT FOUND THEN RAISE EXCEPTION 'Task not available today'; END IF;
  SELECT started_at INTO _start FROM public.task_sessions WHERE user_id = auth.uid() AND task_id = _task_id;
  IF _start IS NULL THEN RAISE EXCEPTION 'Open the game first'; END IF;
  IF now() < _start + make_interval(secs => _t.min_seconds) THEN RAISE EXCEPTION 'Minimum play time not reached'; END IF;
  IF EXISTS (SELECT 1 FROM public.task_completions WHERE user_id = auth.uid() AND task_id = _task_id) THEN RAISE EXCEPTION 'Already claimed'; END IF;
  INSERT INTO public.task_completions (task_id, user_id) VALUES (_task_id, auth.uid());
  INSERT INTO public.farcoin_balances (user_id, balance) VALUES (auth.uid(), _t.reward_coins)
  ON CONFLICT (user_id) DO UPDATE SET balance = public.farcoin_balances.balance + _t.reward_coins, updated_at = now()
  RETURNING balance INTO _bal;
  RETURN _bal;
END $$;

CREATE OR REPLACE FUNCTION public.record_game_visit(_game_id uuid, _player_key text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND public.is_user_banned(auth.uid()) THEN RETURN; END IF;
  UPDATE public.games SET plays = plays + 1 WHERE id = _game_id AND published;
  IF NOT EXISTS (SELECT 1 FROM public.game_players WHERE game_id = _game_id AND player_key = _player_key) THEN
    INSERT INTO public.game_players (game_id, player_key) VALUES (_game_id, _player_key);
    UPDATE public.games SET player_count = player_count + 1 WHERE id = _game_id;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.admin_adjust_farcoins(_email text, _amount integer, _set boolean)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE _uid uuid; _bal integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(trim(_email));
  IF _uid IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;
  INSERT INTO public.farcoin_balances (user_id, balance) VALUES (_uid, GREATEST(0, _amount))
  ON CONFLICT (user_id) DO UPDATE SET balance = GREATEST(0, CASE WHEN _set THEN _amount ELSE public.farcoin_balances.balance + _amount END), updated_at = now()
  RETURNING balance INTO _bal;
  INSERT INTO public.moderation_logs (actor_id, action, target_user_id, details)
  VALUES (auth.uid(), 'adjust_farcoins', _uid, jsonb_build_object('mode', CASE WHEN _set THEN 'set' ELSE 'adjust' END, 'amount', _amount, 'new_balance', _bal));
  RETURN _bal;
END $$;

-- 11. Public read RPCs (username availability, role badges, public profile recent games, favorite counts)
CREATE OR REPLACE FUNCTION public.is_username_available(_username text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    char_length(btrim(COALESCE(_username, ''))) BETWEEN 2 AND 50
    AND btrim(COALESCE(_username, '')) !~ '[\x00-\x1F\x7F/\\]'
    AND NOT EXISTS (
      SELECT 1 FROM public.profiles WHERE lower(username) = lower(btrim(_username))
    )
$$;
GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_public_roles(_user_ids uuid[])
RETURNS TABLE(user_id uuid, role public.app_role)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT ur.user_id,
    (ARRAY_AGG(ur.role ORDER BY public.role_rank(ur.role) DESC))[1] AS role
  FROM public.user_roles ur
  WHERE ur.user_id = ANY(_user_ids)
  GROUP BY ur.user_id
$$;
GRANT EXECUTE ON FUNCTION public.get_public_roles(uuid[]) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_profile_recent_games(_user_id uuid)
RETURNS SETOF public.games
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT g.*
  FROM public.recently_played rp
  JOIN public.games g ON g.id = rp.game_id
  WHERE rp.user_id = _user_id
    AND g.published = true
    AND g.pending_update = false
  ORDER BY rp.played_at DESC
  LIMIT 10
$$;
GRANT EXECUTE ON FUNCTION public.get_profile_recent_games(uuid) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_game_favorite_counts()
RETURNS TABLE(game_id uuid, favorite_count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gf.game_id, COUNT(*)::bigint AS favorite_count
  FROM public.game_favorites gf
  JOIN public.games g ON g.id = gf.game_id
  WHERE g.published = true AND g.pending_update = false
  GROUP BY gf.game_id
$$;
GRANT EXECUTE ON FUNCTION public.get_game_favorite_counts() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_my_active_ban()
RETURNS TABLE(id uuid, reason text, duration_key text, starts_at timestamptz, expires_at timestamptz)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT b.id, b.reason, b.duration_key, b.starts_at, b.expires_at
  FROM public.user_bans b
  WHERE b.user_id = auth.uid()
    AND b.revoked_at IS NULL
    AND (b.expires_at IS NULL OR b.expires_at > now())
  ORDER BY b.starts_at DESC
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.get_my_active_ban() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_active_ban() TO authenticated, service_role;

-- 12. Staff & Owner RPCs
CREATE OR REPLACE FUNCTION public.admin_list_users(_search text DEFAULT '')
RETURNS TABLE(
  user_id uuid,
  username text,
  email text,
  avatar_path text,
  role public.app_role,
  created_at timestamptz,
  is_banned boolean,
  active_ban_id uuid,
  ban_reason text,
  ban_duration text,
  ban_expires_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE _q text := lower(btrim(COALESCE(_search, '')));
BEGIN
  IF NOT public.has_role(auth.uid(), 'mod') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN QUERY
  SELECT
    u.id AS user_id,
    COALESCE(p.username, split_part(COALESCE(u.email, 'user'), '@', 1)) AS username,
    u.email::text AS email,
    p.avatar_path,
    COALESCE(
      (SELECT ur.role FROM public.user_roles ur WHERE ur.user_id = u.id ORDER BY public.role_rank(ur.role) DESC LIMIT 1),
      'user'::public.app_role
    ) AS role,
    COALESCE(p.created_at, u.created_at) AS created_at,
    (ab.id IS NOT NULL) AS is_banned,
    ab.id AS active_ban_id,
    ab.reason AS ban_reason,
    ab.duration_key AS ban_duration,
    ab.expires_at AS ban_expires_at
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.user_id = u.id
  LEFT JOIN LATERAL (
    SELECT b.id, b.reason, b.duration_key, b.expires_at
    FROM public.user_bans b
    WHERE b.user_id = u.id
      AND b.revoked_at IS NULL
      AND (b.expires_at IS NULL OR b.expires_at > now())
    ORDER BY b.starts_at DESC
    LIMIT 1
  ) ab ON true
  WHERE _q = ''
     OR lower(COALESCE(p.username, '')) LIKE '%' || _q || '%'
     OR lower(COALESCE(u.email::text, '')) LIKE '%' || _q || '%'
  ORDER BY u.created_at DESC
  LIMIT 100;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_list_users(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_ban_user(_target_user_id uuid, _duration_key text, _reason text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  _actor uuid := auth.uid();
  _actor_rank integer;
  _target_rank integer;
  _clean_reason text := btrim(COALESCE(_reason, ''));
  _expires timestamptz;
  _ban_id uuid;
BEGIN
  IF NOT public.has_role(_actor, 'mod') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF _target_user_id IS NULL OR _target_user_id = _actor THEN RAISE EXCEPTION 'Cannot ban yourself'; END IF;
  IF char_length(_clean_reason) < 3 OR char_length(_clean_reason) > 500 THEN
    RAISE EXCEPTION 'Ban reason must be between 3 and 500 characters';
  END IF;

  SELECT COALESCE(MAX(public.role_rank(role)), 1) INTO _actor_rank FROM public.user_roles WHERE user_id = _actor;
  SELECT COALESCE(MAX(public.role_rank(role)), 1) INTO _target_rank FROM public.user_roles WHERE user_id = _target_user_id;

  IF _target_rank >= 4 THEN RAISE EXCEPTION 'Owner cannot be banned'; END IF;
  IF _actor_rank <= _target_rank THEN RAISE EXCEPTION 'Insufficient permissions to ban this user'; END IF;

  _expires := CASE _duration_key
    WHEN '1h' THEN now() + interval '1 hour'
    WHEN '24h' THEN now() + interval '24 hours'
    WHEN '3d' THEN now() + interval '3 days'
    WHEN '7d' THEN now() + interval '7 days'
    WHEN '14d' THEN now() + interval '14 days'
    WHEN '30d' THEN now() + interval '30 days'
    WHEN 'permanent' THEN NULL
    ELSE NULL
  END;
  IF _duration_key NOT IN ('1h', '24h', '3d', '7d', '14d', '30d', 'permanent') THEN
    RAISE EXCEPTION 'Invalid ban duration';
  END IF;

  -- Close any prior active ban so one active ban exists per user
  UPDATE public.user_bans
  SET revoked_at = now(), revoked_by = _actor, revoke_reason = 'Superseded by new ban'
  WHERE user_id = _target_user_id AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now());

  INSERT INTO public.user_bans (user_id, reason, duration_key, banned_by, starts_at, expires_at)
  VALUES (_target_user_id, _clean_reason, _duration_key, _actor, now(), _expires)
  RETURNING id INTO _ban_id;

  INSERT INTO public.moderation_logs (actor_id, action, target_user_id, details)
  VALUES (_actor, 'ban', _target_user_id, jsonb_build_object('ban_id', _ban_id, 'duration_key', _duration_key, 'reason', _clean_reason, 'expires_at', _expires));

  RETURN _ban_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_ban_user(uuid, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_ban_user(uuid, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_unban_user(_ban_id uuid, _note text DEFAULT '')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  _actor uuid := auth.uid();
  _row public.user_bans;
BEGIN
  IF NOT public.has_role(_actor, 'mod') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO _row FROM public.user_bans WHERE id = _ban_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ban not found'; END IF;
  IF _row.revoked_at IS NOT NULL THEN RETURN; END IF;

  UPDATE public.user_bans
  SET revoked_at = now(), revoked_by = _actor, revoke_reason = NULLIF(btrim(COALESCE(_note, '')), '')
  WHERE id = _ban_id;

  INSERT INTO public.moderation_logs (actor_id, action, target_user_id, details)
  VALUES (_actor, 'unban', _row.user_id, jsonb_build_object('ban_id', _ban_id, 'note', btrim(COALESCE(_note, ''))));
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_unban_user(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_unban_user(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_list_bans(_only_active boolean DEFAULT false)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  username text,
  email text,
  reason text,
  duration_key text,
  banned_by uuid,
  banned_by_name text,
  starts_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid,
  revoked_by_name text,
  revoke_reason text,
  status text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'mod') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN QUERY
  SELECT
    b.id,
    b.user_id,
    COALESCE(pt.username, left(b.user_id::text, 8)) AS username,
    ut.email::text AS email,
    b.reason,
    b.duration_key,
    b.banned_by,
    COALESCE(pa.username, left(b.banned_by::text, 8)) AS banned_by_name,
    b.starts_at,
    b.expires_at,
    b.revoked_at,
    b.revoked_by,
    COALESCE(pr.username, left(b.revoked_by::text, 8)) AS revoked_by_name,
    b.revoke_reason,
    CASE
      WHEN b.revoked_at IS NOT NULL THEN 'revoked'
      WHEN b.expires_at IS NOT NULL AND b.expires_at <= now() THEN 'expired'
      ELSE 'active'
    END AS status
  FROM public.user_bans b
  LEFT JOIN public.profiles pt ON pt.user_id = b.user_id
  LEFT JOIN auth.users ut ON ut.id = b.user_id
  LEFT JOIN public.profiles pa ON pa.user_id = b.banned_by
  LEFT JOIN public.profiles pr ON pr.user_id = b.revoked_by
  WHERE (NOT _only_active) OR (b.revoked_at IS NULL AND (b.expires_at IS NULL OR b.expires_at > now()))
  ORDER BY b.starts_at DESC
  LIMIT 200;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_list_bans(boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_bans(boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_delete_chat_message(_message_id uuid, _reason text DEFAULT '')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  _actor uuid := auth.uid();
  _msg public.chat_messages;
BEGIN
  IF NOT public.has_role(_actor, 'mod') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO _msg FROM public.chat_messages WHERE id = _message_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Message not found'; END IF;

  DELETE FROM public.chat_messages WHERE id = _message_id;

  INSERT INTO public.moderation_logs (actor_id, action, target_user_id, details)
  VALUES (
    _actor,
    'delete_chat_message',
    _msg.user_id,
    jsonb_build_object('message_id', _msg.id, 'author_name', _msg.author_name, 'excerpt', left(_msg.body, 140), 'reason', btrim(COALESCE(_reason, '')))
  );
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_delete_chat_message(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_chat_message(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_list_moderation_logs(_limit integer DEFAULT 100)
RETURNS TABLE(
  id uuid,
  actor_id uuid,
  actor_name text,
  action text,
  target_user_id uuid,
  target_name text,
  details jsonb,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'mod') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN QUERY
  SELECT
    l.id,
    l.actor_id,
    COALESCE(pa.username, left(l.actor_id::text, 8)) AS actor_name,
    l.action,
    l.target_user_id,
    CASE WHEN l.target_user_id IS NULL THEN NULL ELSE COALESCE(pt.username, left(l.target_user_id::text, 8)) END AS target_name,
    l.details,
    l.created_at
  FROM public.moderation_logs l
  LEFT JOIN public.profiles pa ON pa.user_id = l.actor_id
  LEFT JOIN public.profiles pt ON pt.user_id = l.target_user_id
  ORDER BY l.created_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(_limit, 100), 300));
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_list_moderation_logs(integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_moderation_logs(integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.owner_set_user_role(_target_user_id uuid, _new_role public.app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  _actor uuid := auth.uid();
  _old_role public.app_role;
BEGIN
  IF NOT public.has_role(_actor, 'owner') THEN RAISE EXCEPTION 'Owner only'; END IF;
  IF _target_user_id IS NULL THEN RAISE EXCEPTION 'Invalid user'; END IF;
  IF _target_user_id = _actor AND _new_role <> 'owner' THEN RAISE EXCEPTION 'Owner cannot demote themselves'; END IF;

  SELECT role INTO _old_role FROM public.user_roles WHERE user_id = _target_user_id ORDER BY public.role_rank(role) DESC LIMIT 1;

  DELETE FROM public.user_roles WHERE user_id = _target_user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (_target_user_id, _new_role);

  INSERT INTO public.moderation_logs (actor_id, action, target_user_id, details)
  VALUES (_actor, 'change_role', _target_user_id, jsonb_build_object('from', COALESCE(_old_role::text, 'user'), 'to', _new_role::text));
END $$;
REVOKE EXECUTE ON FUNCTION public.owner_set_user_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owner_set_user_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.owner_update_role_style(_role public.app_role, _label text, _color text, _badge_bg text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  _actor uuid := auth.uid();
  _clean_label text := btrim(COALESCE(_label, ''));
BEGIN
  IF NOT public.has_role(_actor, 'owner') THEN RAISE EXCEPTION 'Owner only'; END IF;
  IF char_length(_clean_label) < 1 OR char_length(_clean_label) > 24 THEN
    RAISE EXCEPTION 'Label must be 1 to 24 characters';
  END IF;
  IF _color !~ '^#[0-9A-Fa-f]{6}$' OR _badge_bg !~ '^#[0-9A-Fa-f]{6}$' THEN
    RAISE EXCEPTION 'Colors must be 6-digit hex codes';
  END IF;

  INSERT INTO public.role_configs (role, label, color, badge_bg, updated_at)
  VALUES (_role, _clean_label, _color, _badge_bg, now())
  ON CONFLICT (role) DO UPDATE SET label = EXCLUDED.label, color = EXCLUDED.color, badge_bg = EXCLUDED.badge_bg, updated_at = now();

  INSERT INTO public.moderation_logs (actor_id, action, target_user_id, details)
  VALUES (_actor, 'update_role_style', NULL, jsonb_build_object('role', _role::text, 'label', _clean_label, 'color', _color, 'badge_bg', _badge_bg));
END $$;
REVOKE EXECUTE ON FUNCTION public.owner_update_role_style(public.app_role, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.owner_update_role_style(public.app_role, text, text, text) TO authenticated, service_role;

-- 13. Add user_bans to supabase_realtime for instant kick & instant unban
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'user_bans'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.user_bans;
  END IF;
END $$;