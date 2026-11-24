CREATE TABLE public.farcoin_balances (
  user_id uuid PRIMARY KEY,
  balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.farcoin_balances TO authenticated;
GRANT ALL ON public.farcoin_balances TO service_role;
ALTER TABLE public.farcoin_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own balance" ON public.farcoin_balances FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
ALTER PUBLICATION supabase_realtime ADD TABLE public.farcoin_balances;

CREATE TABLE public.task_sessions (
  user_id uuid NOT NULL,
  task_id uuid NOT NULL REFERENCES public.daily_tasks(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, task_id)
);
GRANT SELECT ON public.task_sessions TO authenticated;
GRANT ALL ON public.task_sessions TO service_role;
ALTER TABLE public.task_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own sessions" ON public.task_sessions FOR SELECT TO authenticated USING (user_id = auth.uid());

ALTER TABLE public.daily_tasks ADD COLUMN reward_coins integer NOT NULL DEFAULT 0 CHECK (reward_coins >= 0),
  ADD COLUMN min_seconds integer NOT NULL DEFAULT 30 CHECK (min_seconds >= 0 AND min_seconds <= 86400),
  ADD COLUMN pending_update boolean NOT NULL DEFAULT false;
ALTER TABLE public.games ADD COLUMN is_paid boolean NOT NULL DEFAULT false,
  ADD COLUMN price numeric(10,2) CHECK (price IS NULL OR price >= 0),
  ADD COLUMN pending_update boolean NOT NULL DEFAULT false;
ALTER TABLE public.site_news ADD COLUMN pending_update boolean NOT NULL DEFAULT false;

DROP POLICY "Read daily tasks" ON public.daily_tasks;
CREATE POLICY "Read daily tasks" ON public.daily_tasks FOR SELECT TO anon, authenticated USING (
  (NOT pending_update AND EXISTS (SELECT 1 FROM public.games g WHERE g.id = daily_tasks.game_id AND g.published))
  OR public.has_role(auth.uid(), 'admin'));
DROP POLICY "Complete own daily task" ON public.task_completions;

CREATE OR REPLACE FUNCTION public.start_task_session(_task_id uuid) RETURNS timestamptz
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _at timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.daily_tasks t JOIN public.games g ON g.id = t.game_id
    WHERE t.id = _task_id AND NOT t.pending_update AND g.published AND t.task_date = (now() AT TIME ZONE 'UTC')::date) THEN
    RAISE EXCEPTION 'Task not available today'; END IF;
  INSERT INTO public.task_sessions (user_id, task_id, started_at) VALUES (auth.uid(), _task_id, now())
  ON CONFLICT (user_id, task_id) DO UPDATE SET started_at = now()
  RETURNING started_at INTO _at;
  RETURN _at;
END $$;

CREATE OR REPLACE FUNCTION public.claim_task_reward(_task_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _t public.daily_tasks; _start timestamptz; _bal integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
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

CREATE OR REPLACE FUNCTION public.admin_get_farcoins(_email text) RETURNS TABLE (user_id uuid, email text, balance integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN QUERY SELECT u.id, u.email::text, COALESCE(b.balance, 0) FROM auth.users u
    LEFT JOIN public.farcoin_balances b ON b.user_id = u.id
    WHERE lower(u.email) = lower(trim(_email));
END $$;

CREATE OR REPLACE FUNCTION public.admin_adjust_farcoins(_email text, _amount integer, _set boolean) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _uid uuid; _bal integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(trim(_email));
  IF _uid IS NULL THEN RAISE EXCEPTION 'User not found'; END IF;
  INSERT INTO public.farcoin_balances (user_id, balance) VALUES (_uid, GREATEST(0, _amount))
  ON CONFLICT (user_id) DO UPDATE SET balance = GREATEST(0, CASE WHEN _set THEN _amount ELSE public.farcoin_balances.balance + _amount END), updated_at = now()
  RETURNING balance INTO _bal;
  RETURN _bal;
END $$;

CREATE OR REPLACE FUNCTION public.publish_pending_update() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _n integer := 0; _c integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  UPDATE public.games SET published = true, pending_update = false, updated_at = now() WHERE pending_update; GET DIAGNOSTICS _c = ROW_COUNT; _n := _n + _c;
  UPDATE public.site_news SET published = true, pending_update = false, created_at = now() WHERE pending_update; GET DIAGNOSTICS _c = ROW_COUNT; _n := _n + _c;
  UPDATE public.daily_tasks SET pending_update = false WHERE pending_update; GET DIAGNOSTICS _c = ROW_COUNT; _n := _n + _c;
  RETURN _n;
END $$;

REVOKE ALL ON FUNCTION public.start_task_session(uuid), public.claim_task_reward(uuid), public.admin_get_farcoins(text), public.admin_adjust_farcoins(text, integer, boolean), public.publish_pending_update() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_task_session(uuid), public.claim_task_reward(uuid), public.admin_get_farcoins(text), public.admin_adjust_farcoins(text, integer, boolean), public.publish_pending_update() TO authenticated;