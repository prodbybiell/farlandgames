-- 1. Update role hierarchy: user(1) < mod(2) < content_creator(3) < admin(4) < owner(5)
CREATE OR REPLACE FUNCTION public.role_rank(_role public.app_role)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT CASE _role
    WHEN 'owner' THEN 5
    WHEN 'admin' THEN 4
    WHEN 'content_creator' THEN 3
    WHEN 'mod' THEN 2
    ELSE 1
  END
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    WHEN NOT (_user_id = auth.uid() OR auth.role() = 'service_role') THEN false
    WHEN _role IN ('mod', 'content_creator', 'admin') AND public.is_user_banned(_user_id) THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = _user_id
        AND public.role_rank(ur.role) >= public.role_rank(_role)
    )
  END
$$;

INSERT INTO public.role_configs (role, label, color, badge_bg)
VALUES ('content_creator', 'CONTENT CREATOR', '#f472b6', '#831843')
ON CONFLICT (role) DO NOTHING;

-- Update admin_ban_user so Owner check uses role_rank('owner') instead of hardcoded 4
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

  IF _target_rank >= public.role_rank('owner'::public.app_role) THEN RAISE EXCEPTION 'Owner cannot be banned'; END IF;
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

-- 2. Exclusive Content Creator banners & banner inventory
ALTER TABLE public.site_backgrounds ADD COLUMN creator_only boolean NOT NULL DEFAULT false;

CREATE TABLE public.user_banners (
  user_id uuid NOT NULL,
  banner_id uuid NOT NULL REFERENCES public.site_backgrounds(id) ON DELETE CASCADE,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, banner_id)
);
CREATE INDEX user_banners_banner_idx ON public.user_banners (banner_id);
GRANT SELECT ON public.user_banners TO authenticated;
GRANT ALL ON public.user_banners TO service_role;
ALTER TABLE public.user_banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_banners_read_own ON public.user_banners
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) AND NOT (select public.is_user_banned((select auth.uid()))));

CREATE TABLE public.creator_banner_claims (
  user_id uuid NOT NULL,
  banner_id uuid NOT NULL REFERENCES public.site_backgrounds(id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, banner_id)
);
CREATE INDEX creator_banner_claims_banner_idx ON public.creator_banner_claims (banner_id);
GRANT SELECT ON public.creator_banner_claims TO authenticated;
GRANT ALL ON public.creator_banner_claims TO service_role;
ALTER TABLE public.creator_banner_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY creator_banner_claims_read_own ON public.creator_banner_claims
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) AND NOT (select public.is_user_banned((select auth.uid()))));

CREATE FUNCTION public.sync_creator_banners()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_added integer := 0;
BEGIN
  IF NOT public.has_role(u, 'content_creator'::public.app_role) THEN
    RETURN 0;
  END IF;
  WITH eligible AS (
    SELECT b.id
    FROM public.site_backgrounds b
    WHERE b.published AND b.creator_only AND NOT b.admin_only
      AND NOT EXISTS (
        SELECT 1 FROM public.creator_banner_claims c
        WHERE c.user_id = u AND c.banner_id = b.id
      )
  ),
  ins_claims AS (
    INSERT INTO public.creator_banner_claims (user_id, banner_id)
    SELECT u, id FROM eligible
    ON CONFLICT DO NOTHING
    RETURNING banner_id
  ),
  ins_banners AS (
    INSERT INTO public.user_banners (user_id, banner_id)
    SELECT u, banner_id FROM ins_claims
    ON CONFLICT DO NOTHING
    RETURNING banner_id
  )
  SELECT count(*)::integer INTO v_added FROM ins_banners;
  RETURN v_added;
END $$;
REVOKE ALL ON FUNCTION public.sync_creator_banners() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_creator_banners() TO authenticated;

-- 3. Trades table (Farcoins, owned games, and exclusive banners)
CREATE TABLE public.trades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  sender_farcoins integer NOT NULL DEFAULT 0 CHECK (sender_farcoins >= 0 AND sender_farcoins <= 10000000),
  recipient_farcoins integer NOT NULL DEFAULT 0 CHECK (recipient_farcoins >= 0 AND recipient_farcoins <= 10000000),
  sender_game_ids uuid[] NOT NULL DEFAULT '{}',
  recipient_game_ids uuid[] NOT NULL DEFAULT '{}',
  sender_banner_ids uuid[] NOT NULL DEFAULT '{}',
  recipient_banner_ids uuid[] NOT NULL DEFAULT '{}',
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  CHECK (sender_id <> recipient_id)
);
CREATE INDEX trades_sender_idx ON public.trades (sender_id, created_at DESC);
CREATE INDEX trades_recipient_idx ON public.trades (recipient_id, created_at DESC);
GRANT SELECT ON public.trades TO authenticated;
GRANT ALL ON public.trades TO service_role;
ALTER TABLE public.trades ENABLE ROW LEVEL SECURITY;
CREATE POLICY trades_read_own ON public.trades
  FOR SELECT TO authenticated
  USING (
    (sender_id = (select auth.uid()) OR recipient_id = (select auth.uid()))
    AND NOT (select public.is_user_banned((select auth.uid())))
  );

-- Update site_backgrounds and storage.objects read policies for creator_only & traded banners
DROP POLICY IF EXISTS "Read published backgrounds" ON public.site_backgrounds;
CREATE POLICY "Read published backgrounds anon" ON public.site_backgrounds
  FOR SELECT TO anon
  USING (published AND NOT admin_only AND NOT creator_only);
CREATE POLICY "Read published backgrounds auth" ON public.site_backgrounds
  FOR SELECT TO authenticated
  USING (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (
      published AND NOT admin_only AND (
        NOT creator_only
        OR EXISTS (SELECT 1 FROM public.user_banners ub WHERE ub.user_id = (select auth.uid()) AND ub.banner_id = id)
        OR (
          (select public.has_role((select auth.uid()), 'content_creator'::public.app_role))
          AND NOT EXISTS (SELECT 1 FROM public.creator_banner_claims c WHERE c.user_id = (select auth.uid()) AND c.banner_id = id)
        )
        OR EXISTS (
          SELECT 1 FROM public.trades tr
          WHERE (tr.sender_id = (select auth.uid()) OR tr.recipient_id = (select auth.uid()))
            AND (id = ANY(tr.sender_banner_ids) OR id = ANY(tr.recipient_banner_ids))
        )
      )
    )
  );

DROP POLICY IF EXISTS "Read published background images" ON storage.objects;
CREATE POLICY "Read published background images anon" ON storage.objects
  FOR SELECT TO anon
  USING (
    bucket_id = 'site-backgrounds'
    AND EXISTS (
      SELECT 1 FROM public.site_backgrounds b
      WHERE b.image_path = objects.name AND b.published AND NOT b.admin_only AND NOT b.creator_only
    )
  );
CREATE POLICY "Read published background images auth" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'site-backgrounds'
    AND (
      (select public.has_role((select auth.uid()), 'admin'::public.app_role))
      OR EXISTS (
        SELECT 1 FROM public.site_backgrounds b
        WHERE b.image_path = objects.name AND b.published AND NOT b.admin_only
          AND (
            NOT b.creator_only
            OR EXISTS (SELECT 1 FROM public.user_banners ub WHERE ub.user_id = (select auth.uid()) AND ub.banner_id = b.id)
            OR (
              (select public.has_role((select auth.uid()), 'content_creator'::public.app_role))
              AND NOT EXISTS (SELECT 1 FROM public.creator_banner_claims c WHERE c.user_id = (select auth.uid()) AND c.banner_id = b.id)
            )
            OR EXISTS (
              SELECT 1 FROM public.trades tr
              WHERE (tr.sender_id = (select auth.uid()) OR tr.recipient_id = (select auth.uid()))
                AND (b.id = ANY(tr.sender_banner_ids) OR b.id = ANY(tr.recipient_banner_ids))
            )
          )
      )
    )
  );

-- Helper RPC to inspect another player's tradeable games & banners (never exposes Farcoins balance!)
CREATE FUNCTION public.get_trade_inventory(_username text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_target uuid;
  v_uname text;
  v_games jsonb;
  v_banners jsonb;
BEGIN
  SELECT user_id, username INTO v_target, v_uname
  FROM public.profiles
  WHERE lower(username) = lower(btrim(COALESCE(_username, '')));
  IF v_target IS NULL THEN
    RAISE EXCEPTION 'Jogador não encontrado';
  END IF;
  IF public.is_user_banned(v_target) THEN
    RAISE EXCEPTION 'Este jogador não está disponível para trocas';
  END IF;

  -- If target is a content creator and hasn't claimed yet, include unclaimed creator banners only after they sync, or sync now safely
  IF EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = v_target AND public.role_rank(ur.role) >= public.role_rank('content_creator'::public.app_role)
  ) THEN
    WITH eligible AS (
      SELECT b.id FROM public.site_backgrounds b
      WHERE b.published AND b.creator_only AND NOT b.admin_only
        AND NOT EXISTS (SELECT 1 FROM public.creator_banner_claims c WHERE c.user_id = v_target AND c.banner_id = b.id)
    ),
    ins_c AS (
      INSERT INTO public.creator_banner_claims(user_id, banner_id)
      SELECT v_target, id FROM eligible ON CONFLICT DO NOTHING RETURNING banner_id
    )
    INSERT INTO public.user_banners(user_id, banner_id)
    SELECT v_target, banner_id FROM ins_c ON CONFLICT DO NOTHING;
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'slug', g.slug, 'thumbnail_url', g.thumbnail_url) ORDER BY g.title), '[]'::jsonb)
  INTO v_games
  FROM public.game_purchases gp
  JOIN public.games g ON g.id = gp.game_id
  WHERE gp.user_id = v_target AND g.published AND NOT g.pending_update;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'image_path', b.image_path) ORDER BY b.name), '[]'::jsonb)
  INTO v_banners
  FROM public.user_banners ub
  JOIN public.site_backgrounds b ON b.id = ub.banner_id
  WHERE ub.user_id = v_target AND b.published AND b.creator_only AND NOT b.admin_only;

  RETURN jsonb_build_object('user_id', v_target, 'username', v_uname, 'games', v_games, 'banners', v_banners);
END $$;
REVOKE ALL ON FUNCTION public.get_trade_inventory(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_trade_inventory(text) TO authenticated;

CREATE FUNCTION public.create_trade(
  _recipient_username text,
  _sender_farcoins integer DEFAULT 0,
  _recipient_farcoins integer DEFAULT 0,
  _sender_game_ids uuid[] DEFAULT '{}',
  _recipient_game_ids uuid[] DEFAULT '{}',
  _sender_banner_ids uuid[] DEFAULT '{}',
  _recipient_banner_ids uuid[] DEFAULT '{}',
  _note text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  v_recipient uuid;
  v_sf integer := COALESCE(_sender_farcoins, 0);
  v_rf integer := COALESCE(_recipient_farcoins, 0);
  v_sg uuid[] := COALESCE(ARRAY(SELECT DISTINCT x FROM unnest(COALESCE(_sender_game_ids, '{}')) AS x), '{}');
  v_rg uuid[] := COALESCE(ARRAY(SELECT DISTINCT x FROM unnest(COALESCE(_recipient_game_ids, '{}')) AS x), '{}');
  v_sb uuid[] := COALESCE(ARRAY(SELECT DISTINCT x FROM unnest(COALESCE(_sender_banner_ids, '{}')) AS x), '{}');
  v_rb uuid[] := COALESCE(ARRAY(SELECT DISTINCT x FROM unnest(COALESCE(_recipient_banner_ids, '{}')) AS x), '{}');
  v_note text := left(btrim(COALESCE(_note, '')), 300);
  v_balance integer := 0;
  v_count integer;
  v_id uuid;
BEGIN
  SELECT user_id INTO v_recipient FROM public.profiles WHERE lower(username) = lower(btrim(COALESCE(_recipient_username, '')));
  IF v_recipient IS NULL OR v_recipient = u THEN
    RAISE EXCEPTION 'Jogador inválido para troca';
  END IF;
  IF public.is_user_banned(v_recipient) THEN
    RAISE EXCEPTION 'Este jogador não está disponível para trocas';
  END IF;
  IF v_sf < 0 OR v_rf < 0 OR v_sf > 10000000 OR v_rf > 10000000 THEN
    RAISE EXCEPTION 'Quantidade de Farcoins inválida';
  END IF;
  IF v_sf = 0 AND v_rf = 0
     AND cardinality(v_sg) = 0 AND cardinality(v_rg) = 0
     AND cardinality(v_sb) = 0 AND cardinality(v_rb) = 0 THEN
    RAISE EXCEPTION 'Adicione pelo menos um item ou valor em Farcoins à troca';
  END IF;
  IF cardinality(v_sg) > 10 OR cardinality(v_rg) > 10 OR cardinality(v_sb) > 10 OR cardinality(v_rb) > 10 THEN
    RAISE EXCEPTION 'Máximo de 10 jogos e 10 banners por lado na troca';
  END IF;

  -- Check sender balance
  IF v_sf > 0 THEN
    SELECT COALESCE(balance, 0) INTO v_balance FROM public.farcoin_balances WHERE user_id = u;
    IF COALESCE(v_balance, 0) < v_sf THEN
      RAISE EXCEPTION 'Você não tem Farcoins suficientes para esta oferta';
    END IF;
  END IF;

  -- Check sender owns all offered games and recipient doesn't already own them
  IF cardinality(v_sg) > 0 THEN
    SELECT count(*) INTO v_count FROM public.game_purchases WHERE user_id = u AND game_id = ANY(v_sg);
    IF v_count <> cardinality(v_sg) THEN
      RAISE EXCEPTION 'Você não possui todos os jogos selecionados';
    END IF;
    IF EXISTS (SELECT 1 FROM public.game_purchases WHERE user_id = v_recipient AND game_id = ANY(v_sg)) THEN
      RAISE EXCEPTION 'O outro jogador já possui um dos jogos ofertados';
    END IF;
  END IF;

  -- Check recipient owns all requested games and sender doesn't already own them
  IF cardinality(v_rg) > 0 THEN
    SELECT count(*) INTO v_count FROM public.game_purchases WHERE user_id = v_recipient AND game_id = ANY(v_rg);
    IF v_count <> cardinality(v_rg) THEN
      RAISE EXCEPTION 'O outro jogador não possui todos os jogos pedidos';
    END IF;
    IF EXISTS (SELECT 1 FROM public.game_purchases WHERE user_id = u AND game_id = ANY(v_rg)) THEN
      RAISE EXCEPTION 'Você já possui um dos jogos pedidos';
    END IF;
  END IF;

  -- Check sender owns all offered exclusive banners and recipient doesn't already own them
  IF cardinality(v_sb) > 0 THEN
    SELECT count(*) INTO v_count
    FROM public.user_banners ub
    JOIN public.site_backgrounds b ON b.id = ub.banner_id
    WHERE ub.user_id = u AND ub.banner_id = ANY(v_sb) AND b.published AND b.creator_only AND NOT b.admin_only;
    IF v_count <> cardinality(v_sb) THEN
      RAISE EXCEPTION 'Você não possui todos os banners exclusivos selecionados';
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_banners WHERE user_id = v_recipient AND banner_id = ANY(v_sb)) THEN
      RAISE EXCEPTION 'O outro jogador já possui um dos banners ofertados';
    END IF;
  END IF;

  -- Check recipient owns all requested exclusive banners and sender doesn't already own them
  IF cardinality(v_rb) > 0 THEN
    SELECT count(*) INTO v_count
    FROM public.user_banners ub
    JOIN public.site_backgrounds b ON b.id = ub.banner_id
    WHERE ub.user_id = v_recipient AND ub.banner_id = ANY(v_rb) AND b.published AND b.creator_only AND NOT b.admin_only;
    IF v_count <> cardinality(v_rb) THEN
      RAISE EXCEPTION 'O outro jogador não possui todos os banners pedidos';
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_banners WHERE user_id = u AND banner_id = ANY(v_rb)) THEN
      RAISE EXCEPTION 'Você já possui um dos banners pedidos';
    END IF;
  END IF;

  INSERT INTO public.trades (
    sender_id, recipient_id,
    sender_farcoins, recipient_farcoins,
    sender_game_ids, recipient_game_ids,
    sender_banner_ids, recipient_banner_ids,
    note
  )
  VALUES (u, v_recipient, v_sf, v_rf, v_sg, v_rg, v_sb, v_rb, v_note)
  RETURNING id INTO v_id;

  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.create_trade(text, integer, integer, uuid[], uuid[], uuid[], uuid[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_trade(text, integer, integer, uuid[], uuid[], uuid[], uuid[], text) TO authenticated;

CREATE FUNCTION public.accept_trade(_trade_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  t public.trades;
  v_first uuid;
  v_second uuid;
  v_sender_bal integer;
  v_recipient_bal integer;
  v_count integer;
BEGIN
  SELECT * INTO t FROM public.trades WHERE id = _trade_id FOR UPDATE;
  IF NOT FOUND OR t.recipient_id <> u OR t.status <> 'pending' THEN
    RAISE EXCEPTION 'Troca indisponível ou já finalizada';
  END IF;
  IF public.is_user_banned(t.sender_id) THEN
    RAISE EXCEPTION 'O remetente desta troca está banido';
  END IF;

  -- Lock Farcoin balances in deterministic order to avoid deadlocks
  v_first := LEAST(t.sender_id, t.recipient_id);
  v_second := GREATEST(t.sender_id, t.recipient_id);
  INSERT INTO public.farcoin_balances(user_id, balance) VALUES (v_first, 0), (v_second, 0) ON CONFLICT DO NOTHING;
  PERFORM 1 FROM public.farcoin_balances WHERE user_id = v_first FOR UPDATE;
  PERFORM 1 FROM public.farcoin_balances WHERE user_id = v_second FOR UPDATE;

  SELECT balance INTO v_sender_bal FROM public.farcoin_balances WHERE user_id = t.sender_id;
  SELECT balance INTO v_recipient_bal FROM public.farcoin_balances WHERE user_id = t.recipient_id;

  IF v_sender_bal < t.sender_farcoins THEN
    RAISE EXCEPTION 'O remetente não tem mais Farcoins suficientes';
  END IF;
  IF v_recipient_bal < t.recipient_farcoins THEN
    RAISE EXCEPTION 'Você não tem Farcoins suficientes para aceitar esta troca';
  END IF;

  -- Re-verify game ownership under lock
  IF cardinality(t.sender_game_ids) > 0 THEN
    SELECT count(*) INTO v_count FROM public.game_purchases WHERE user_id = t.sender_id AND game_id = ANY(t.sender_game_ids);
    IF v_count <> cardinality(t.sender_game_ids) THEN
      RAISE EXCEPTION 'O remetente não possui mais todos os jogos ofertados';
    END IF;
    IF EXISTS (SELECT 1 FROM public.game_purchases WHERE user_id = t.recipient_id AND game_id = ANY(t.sender_game_ids)) THEN
      RAISE EXCEPTION 'Você já possui um dos jogos ofertados';
    END IF;
  END IF;

  IF cardinality(t.recipient_game_ids) > 0 THEN
    SELECT count(*) INTO v_count FROM public.game_purchases WHERE user_id = t.recipient_id AND game_id = ANY(t.recipient_game_ids);
    IF v_count <> cardinality(t.recipient_game_ids) THEN
      RAISE EXCEPTION 'Você não possui mais todos os jogos pedidos';
    END IF;
    IF EXISTS (SELECT 1 FROM public.game_purchases WHERE user_id = t.sender_id AND game_id = ANY(t.recipient_game_ids)) THEN
      RAISE EXCEPTION 'O remetente já possui um dos jogos pedidos';
    END IF;
  END IF;

  -- Re-verify exclusive banner ownership
  IF cardinality(t.sender_banner_ids) > 0 THEN
    SELECT count(*) INTO v_count FROM public.user_banners WHERE user_id = t.sender_id AND banner_id = ANY(t.sender_banner_ids);
    IF v_count <> cardinality(t.sender_banner_ids) THEN
      RAISE EXCEPTION 'O remetente não possui mais todos os banners ofertados';
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_banners WHERE user_id = t.recipient_id AND banner_id = ANY(t.sender_banner_ids)) THEN
      RAISE EXCEPTION 'Você já possui um dos banners ofertados';
    END IF;
  END IF;

  IF cardinality(t.recipient_banner_ids) > 0 THEN
    SELECT count(*) INTO v_count FROM public.user_banners WHERE user_id = t.recipient_id AND banner_id = ANY(t.recipient_banner_ids);
    IF v_count <> cardinality(t.recipient_banner_ids) THEN
      RAISE EXCEPTION 'Você não possui mais todos os banners pedidos';
    END IF;
    IF EXISTS (SELECT 1 FROM public.user_banners WHERE user_id = t.sender_id AND banner_id = ANY(t.recipient_banner_ids)) THEN
      RAISE EXCEPTION 'O remetente já possui um dos banners pedidos';
    END IF;
  END IF;

  -- Execute Farcoins transfer
  IF t.sender_farcoins <> 0 OR t.recipient_farcoins <> 0 THEN
    UPDATE public.farcoin_balances
    SET balance = balance - t.sender_farcoins + t.recipient_farcoins, updated_at = now()
    WHERE user_id = t.sender_id;

    UPDATE public.farcoin_balances
    SET balance = balance - t.recipient_farcoins + t.sender_farcoins, updated_at = now()
    WHERE user_id = t.recipient_id;
  END IF;

  -- Execute games transfer
  IF cardinality(t.sender_game_ids) > 0 THEN
    DELETE FROM public.game_purchases WHERE user_id = t.sender_id AND game_id = ANY(t.sender_game_ids);
    INSERT INTO public.game_purchases(user_id, game_id, price)
    SELECT t.recipient_id, unnest(t.sender_game_ids), 0
    ON CONFLICT DO NOTHING;
  END IF;

  IF cardinality(t.recipient_game_ids) > 0 THEN
    DELETE FROM public.game_purchases WHERE user_id = t.recipient_id AND game_id = ANY(t.recipient_game_ids);
    INSERT INTO public.game_purchases(user_id, game_id, price)
    SELECT t.sender_id, unnest(t.recipient_game_ids), 0
    ON CONFLICT DO NOTHING;
  END IF;

  -- Execute exclusive banners transfer
  IF cardinality(t.sender_banner_ids) > 0 THEN
    DELETE FROM public.user_banners WHERE user_id = t.sender_id AND banner_id = ANY(t.sender_banner_ids);
    INSERT INTO public.user_banners(user_id, banner_id)
    SELECT t.recipient_id, unnest(t.sender_banner_ids)
    ON CONFLICT DO NOTHING;
  END IF;

  IF cardinality(t.recipient_banner_ids) > 0 THEN
    DELETE FROM public.user_banners WHERE user_id = t.recipient_id AND banner_id = ANY(t.recipient_banner_ids);
    INSERT INTO public.user_banners(user_id, banner_id)
    SELECT t.sender_id, unnest(t.recipient_banner_ids)
    ON CONFLICT DO NOTHING;
  END IF;

  UPDATE public.trades SET status = 'accepted', responded_at = now() WHERE id = t.id;
END $$;
REVOKE ALL ON FUNCTION public.accept_trade(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_trade(uuid) TO authenticated;

CREATE FUNCTION public.cancel_or_decline_trade(_trade_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  u uuid := public.require_event_user();
  t public.trades;
BEGIN
  SELECT * INTO t FROM public.trades WHERE id = _trade_id FOR UPDATE;
  IF NOT FOUND OR t.status <> 'pending' THEN
    RAISE EXCEPTION 'Troca indisponível ou já finalizada';
  END IF;
  IF t.sender_id = u THEN
    UPDATE public.trades SET status = 'cancelled', responded_at = now() WHERE id = t.id;
  ELSIF t.recipient_id = u THEN
    UPDATE public.trades SET status = 'declined', responded_at = now() WHERE id = t.id;
  ELSE
    RAISE EXCEPTION 'Sem permissão';
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.cancel_or_decline_trade(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_or_decline_trade(uuid) TO authenticated;

-- Enable Realtime on trades
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'trades'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.trades;
  END IF;
END $$;