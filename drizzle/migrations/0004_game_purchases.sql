CREATE TABLE public.game_purchases (
  user_id uuid NOT NULL,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  price integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_id)
);
GRANT SELECT ON public.game_purchases TO authenticated;
GRANT ALL ON public.game_purchases TO service_role;
ALTER TABLE public.game_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own purchases" ON public.game_purchases FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.purchase_game(_game_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _cost integer; _bal integer;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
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
REVOKE EXECUTE ON FUNCTION public.purchase_game(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.purchase_game(uuid) TO authenticated;