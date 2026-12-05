-- 1. Admin AI credit limits (Owner: 500, Admin: 20)
CREATE TABLE public.admin_ai_usage (
  user_id uuid PRIMARY KEY,
  credits_used integer NOT NULL DEFAULT 0 CHECK (credits_used >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.admin_ai_usage TO authenticated;
GRANT ALL ON public.admin_ai_usage TO service_role;
ALTER TABLE public.admin_ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_ai_usage_read ON public.admin_ai_usage
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) AND NOT (select public.is_user_banned((select auth.uid()))));

CREATE FUNCTION public.get_my_admin_ai_credits()
RETURNS TABLE(credits_used integer, credit_limit integer, remaining integer, is_owner boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := auth.uid();
  v_owner boolean;
  v_admin boolean;
  v_limit integer;
  v_used integer := 0;
BEGIN
  IF u IS NULL OR public.is_user_banned(u) THEN
    RETURN;
  END IF;
  v_owner := public.has_role(u, 'owner');
  v_admin := public.has_role(u, 'admin');
  IF NOT v_admin THEN
    RETURN;
  END IF;
  v_limit := CASE WHEN v_owner THEN 500 ELSE 20 END;
  SELECT COALESCE(a.credits_used, 0) INTO v_used FROM public.admin_ai_usage a WHERE a.user_id = u;
  v_used := COALESCE(v_used, 0);
  RETURN QUERY SELECT v_used, v_limit, GREATEST(0, v_limit - v_used), v_owner;
END $$;
REVOKE ALL ON FUNCTION public.get_my_admin_ai_credits() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_admin_ai_credits() TO authenticated, service_role;

CREATE FUNCTION public.consume_admin_ai_credit()
RETURNS TABLE(allowed boolean, credits_used integer, credit_limit integer, remaining integer, is_owner boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_owner boolean;
  v_admin boolean;
  v_limit integer;
  v_used integer;
BEGIN
  v_owner := public.has_role(u, 'owner');
  v_admin := public.has_role(u, 'admin');
  IF NOT v_admin THEN
    RAISE EXCEPTION 'Apenas administradores podem usar a IA Admin';
  END IF;
  v_limit := CASE WHEN v_owner THEN 500 ELSE 20 END;
  INSERT INTO public.admin_ai_usage(user_id, credits_used) VALUES (u, 0) ON CONFLICT (user_id) DO NOTHING;
  SELECT a.credits_used INTO v_used FROM public.admin_ai_usage a WHERE a.user_id = u FOR UPDATE;
  IF v_used >= v_limit THEN
    RETURN QUERY SELECT false, v_used, v_limit, 0, v_owner;
    RETURN;
  END IF;
  UPDATE public.admin_ai_usage SET credits_used = credits_used + 1, updated_at = now()
  WHERE user_id = u RETURNING public.admin_ai_usage.credits_used INTO v_used;
  RETURN QUERY SELECT true, v_used, v_limit, GREATEST(0, v_limit - v_used), v_owner;
END $$;
REVOKE ALL ON FUNCTION public.consume_admin_ai_credit() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_admin_ai_credit() TO authenticated, service_role;

CREATE FUNCTION public.refund_admin_ai_credit(_user_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.admin_ai_usage
  SET credits_used = GREATEST(0, credits_used - 1), updated_at = now()
  WHERE user_id = _user_id;
END $$;
REVOKE ALL ON FUNCTION public.refund_admin_ai_credit(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_admin_ai_credit(uuid) TO service_role;

-- 2. Game votes (like / unlike / dislike)
CREATE TABLE public.game_votes (
  user_id uuid NOT NULL,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  vote smallint NOT NULL CHECK (vote IN (-1, 1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_id)
);
CREATE INDEX game_votes_game_vote_idx ON public.game_votes (game_id, vote);
GRANT SELECT ON public.game_votes TO authenticated;
GRANT ALL ON public.game_votes TO service_role;
ALTER TABLE public.game_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY game_votes_read_own ON public.game_votes
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) AND NOT (select public.is_user_banned((select auth.uid()))));

CREATE FUNCTION public.vote_game(_game_id uuid, _vote smallint)
RETURNS smallint
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_existing smallint;
BEGIN
  IF _vote NOT IN (-1, 0, 1) THEN
    RAISE EXCEPTION 'Voto inválido';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.games WHERE id = _game_id AND published AND NOT pending_update) THEN
    RAISE EXCEPTION 'Jogo indisponível';
  END IF;
  SELECT vote INTO v_existing FROM public.game_votes WHERE user_id = u AND game_id = _game_id FOR UPDATE;
  IF _vote = 0 OR v_existing = _vote THEN
    DELETE FROM public.game_votes WHERE user_id = u AND game_id = _game_id;
    RETURN 0;
  END IF;
  INSERT INTO public.game_votes(user_id, game_id, vote, created_at)
  VALUES (u, _game_id, _vote, now())
  ON CONFLICT (user_id, game_id) DO UPDATE SET vote = EXCLUDED.vote, created_at = now();
  RETURN _vote;
END $$;
REVOKE ALL ON FUNCTION public.vote_game(uuid, smallint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.vote_game(uuid, smallint) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_game_activity()
RETURNS TABLE(game_id uuid, playing bigint, visits bigint, likes bigint, dislikes bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT
    a.game_id,
    a.playing_base + floor(t.seconds / 5)::bigint,
    a.visits_base + floor(t.seconds / 5)::bigint * 3,
    a.likes_base + floor(t.seconds / 60)::bigint + COALESCE(v.real_likes, 0),
    a.dislikes_base + floor(t.seconds / 180)::bigint + COALESCE(v.real_dislikes, 0)
  FROM public.game_activity a
  JOIN public.games g ON g.id = a.game_id
  CROSS JOIN LATERAL (SELECT greatest(0, extract(epoch FROM now() - a.started_at)) AS seconds) t
  LEFT JOIN (
    SELECT
      gv.game_id,
      count(*) FILTER (WHERE gv.vote = 1)::bigint AS real_likes,
      count(*) FILTER (WHERE gv.vote = -1)::bigint AS real_dislikes
    FROM public.game_votes gv
    GROUP BY gv.game_id
  ) v ON v.game_id = a.game_id
  WHERE g.published AND NOT g.pending_update AND (auth.uid() IS NULL OR NOT public.is_user_banned(auth.uid()));
$$;
REVOKE EXECUTE ON FUNCTION public.get_game_activity() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_game_activity() TO anon, authenticated, service_role;

-- 3. Private friend messages
CREATE TABLE public.friend_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (sender_id <> recipient_id)
);
CREATE INDEX friend_messages_sender_created_idx ON public.friend_messages (sender_id, created_at DESC);
CREATE INDEX friend_messages_recipient_created_idx ON public.friend_messages (recipient_id, created_at DESC);
CREATE INDEX friend_messages_unread_idx ON public.friend_messages (recipient_id, sender_id) WHERE read_at IS NULL;
GRANT SELECT ON public.friend_messages TO authenticated;
GRANT ALL ON public.friend_messages TO service_role;
ALTER TABLE public.friend_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY friend_messages_read ON public.friend_messages
  FOR SELECT TO authenticated
  USING (
    (sender_id = (select auth.uid()) OR recipient_id = (select auth.uid()))
    AND NOT (select public.is_user_banned((select auth.uid())))
  );

CREATE FUNCTION public.send_friend_message(_friend_id uuid, _body text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_clean text := btrim(COALESCE(_body, ''));
  v_id uuid;
BEGIN
  IF _friend_id IS NULL OR _friend_id = u THEN
    RAISE EXCEPTION 'Amigo inválido';
  END IF;
  IF char_length(v_clean) < 1 OR char_length(v_clean) > 1000 THEN
    RAISE EXCEPTION 'A mensagem deve ter entre 1 e 1000 caracteres';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.friendships
    WHERE status = 'accepted'
      AND LEAST(requester_id, recipient_id) = LEAST(u, _friend_id)
      AND GREATEST(requester_id, recipient_id) = GREATEST(u, _friend_id)
  ) THEN
    RAISE EXCEPTION 'Só é possível conversar com amizades aceitas';
  END IF;
  IF public.is_user_banned(_friend_id) THEN
    RAISE EXCEPTION 'Este utilizador não está disponível';
  END IF;
  INSERT INTO public.friend_messages(sender_id, recipient_id, body)
  VALUES (u, _friend_id, v_clean)
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.send_friend_message(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_friend_message(uuid, text) TO authenticated;

CREATE FUNCTION public.mark_friend_messages_read(_friend_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
BEGIN
  UPDATE public.friend_messages
  SET read_at = now()
  WHERE recipient_id = u AND sender_id = _friend_id AND read_at IS NULL;
END $$;
REVOKE ALL ON FUNCTION public.mark_friend_messages_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_friend_messages_read(uuid) TO authenticated;

-- 4. Game invites between friends
CREATE TABLE public.game_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CHECK (sender_id <> recipient_id)
);
CREATE INDEX game_invites_recipient_idx ON public.game_invites (recipient_id, created_at DESC);
CREATE INDEX game_invites_sender_idx ON public.game_invites (sender_id, created_at DESC);
CREATE INDEX game_invites_game_idx ON public.game_invites (game_id);
GRANT SELECT ON public.game_invites TO authenticated;
GRANT ALL ON public.game_invites TO service_role;
ALTER TABLE public.game_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY game_invites_read ON public.game_invites
  FOR SELECT TO authenticated
  USING (
    (sender_id = (select auth.uid()) OR recipient_id = (select auth.uid()))
    AND NOT (select public.is_user_banned((select auth.uid())))
  );

CREATE FUNCTION public.send_game_invite(_friend_id uuid, _game_id uuid, _note text DEFAULT '')
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_note text := left(btrim(COALESCE(_note, '')), 200);
  v_id uuid;
BEGIN
  IF _friend_id IS NULL OR _friend_id = u THEN
    RAISE EXCEPTION 'Amigo inválido';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.friendships
    WHERE status = 'accepted'
      AND LEAST(requester_id, recipient_id) = LEAST(u, _friend_id)
      AND GREATEST(requester_id, recipient_id) = GREATEST(u, _friend_id)
  ) THEN
    RAISE EXCEPTION 'Só é possível convidar amizades aceitas';
  END IF;
  IF public.is_user_banned(_friend_id) THEN
    RAISE EXCEPTION 'Este utilizador não está disponível';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.games WHERE id = _game_id AND published AND NOT pending_update) THEN
    RAISE EXCEPTION 'Jogo indisponível';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.game_invites
    WHERE sender_id = u AND recipient_id = _friend_id AND game_id = _game_id
      AND status = 'pending' AND created_at > now() - interval '60 seconds'
  ) THEN
    RAISE EXCEPTION 'Aguarde um pouco antes de reenviar este convite';
  END IF;
  INSERT INTO public.game_invites(sender_id, recipient_id, game_id, note)
  VALUES (u, _friend_id, _game_id, v_note)
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.send_game_invite(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_game_invite(uuid, uuid, text) TO authenticated;

CREATE FUNCTION public.respond_game_invite(_invite_id uuid, _accept boolean)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_game_id uuid;
  v_slug text;
BEGIN
  UPDATE public.game_invites
  SET status = CASE WHEN _accept THEN 'accepted' ELSE 'declined' END,
      responded_at = now()
  WHERE id = _invite_id AND recipient_id = u AND status = 'pending'
  RETURNING game_id INTO v_game_id;
  IF v_game_id IS NULL THEN
    RAISE EXCEPTION 'Convite indisponível ou já respondido';
  END IF;
  SELECT slug INTO v_slug FROM public.games WHERE id = v_game_id AND published AND NOT pending_update;
  RETURN v_slug;
END $$;
REVOKE ALL ON FUNCTION public.respond_game_invite(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_game_invite(uuid, boolean) TO authenticated;

-- 5. Enable Realtime for private friend messages & game invites
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'friend_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.friend_messages;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'game_invites'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.game_invites;
  END IF;
END $$;