CREATE TABLE public.farcoin_earnings (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, amount integer NOT NULL, earned_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX farcoin_earnings_user_date_idx ON public.farcoin_earnings(user_id, earned_at DESC);
CREATE INDEX farcoin_earnings_date_idx ON public.farcoin_earnings(earned_at);
GRANT SELECT ON public.farcoin_earnings TO authenticated; GRANT ALL ON public.farcoin_earnings TO service_role;
ALTER TABLE public.farcoin_earnings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own earnings" ON public.farcoin_earnings FOR SELECT TO authenticated USING (user_id=(select auth.uid()) AND (select public.account_mfa_ready()));
CREATE FUNCTION public.record_farcoin_earnings() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$ DECLARE delta integer; BEGIN delta:=NEW.balance-CASE WHEN TG_OP='INSERT' THEN 0 ELSE OLD.balance END; IF delta>0 THEN INSERT INTO public.farcoin_earnings(user_id,amount) VALUES(NEW.user_id,delta); END IF; RETURN NEW; END; $$;
CREATE TRIGGER record_farcoin_earnings AFTER INSERT OR UPDATE OF balance ON public.farcoin_balances FOR EACH ROW EXECUTE FUNCTION public.record_farcoin_earnings();
CREATE FUNCTION public.get_period_leaderboard(_metric text, _country text DEFAULT NULL, _period text DEFAULT 'all') RETURNS TABLE(user_id uuid, username text, country_code text, score bigint, rank bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
WITH boundary AS (SELECT CASE _period WHEN 'daily' THEN date_trunc('day',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' WHEN 'weekly' THEN date_trunc('week',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' WHEN 'monthly' THEN date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' ELSE NULL::timestamptz END AS since), scores AS (
 SELECT p.user_id,p.username,p.country_code, CASE _metric WHEN 'farcoins' THEN CASE WHEN b.since IS NULL THEN coalesce((SELECT balance FROM farcoin_balances f WHERE f.user_id=p.user_id),0)::bigint ELSE coalesce((SELECT sum(amount) FROM farcoin_earnings f WHERE f.user_id=p.user_id AND f.earned_at>=b.since),0)::bigint END WHEN 'games' THEN (SELECT count(*) FROM game_purchases gp WHERE gp.user_id=p.user_id AND (b.since IS NULL OR gp.created_at>=b.since)) WHEN 'achievements' THEN (SELECT count(*) FROM user_achievements ua WHERE ua.user_id=p.user_id AND (b.since IS NULL OR ua.unlocked_at>=b.since)) END AS score
 FROM profiles p CROSS JOIN boundary b WHERE (_country IS NULL OR p.country_code=_country) AND _metric IN ('farcoins','games','achievements') AND _period IN ('all','daily','weekly','monthly') AND (_metric<>'farcoins' OR NOT EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=p.user_id AND r.role='owner'))
), ranked AS (SELECT *,row_number() OVER(ORDER BY score DESC,username,user_id) AS rank FROM scores WHERE _period='all' OR score>0) SELECT * FROM ranked ORDER BY rank LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.get_period_leaderboard(text,text,text) FROM public; GRANT EXECUTE ON FUNCTION public.get_period_leaderboard(text,text,text) TO anon,authenticated;
CREATE TABLE public.roulette_prizes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, scope text NOT NULL DEFAULT 'normal' CHECK(scope IN ('normal','henricaco')), kind text NOT NULL CHECK(kind IN ('coins','game','banner')), coins integer NOT NULL DEFAULT 0 CHECK(coins>=0 AND coins<=1000000), game_id uuid REFERENCES public.games(id), banner_id uuid REFERENCES public.site_backgrounds(id), weight integer NOT NULL DEFAULT 1 CHECK(weight>0 AND weight<=1000000), published boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), CHECK((kind='coins' AND coins>0 AND game_id IS NULL AND banner_id IS NULL) OR (kind='game' AND game_id IS NOT NULL AND banner_id IS NULL AND coins=0) OR (kind='banner' AND banner_id IS NOT NULL AND game_id IS NULL AND coins=0)));
CREATE INDEX roulette_prizes_game_idx ON public.roulette_prizes(game_id); CREATE INDEX roulette_prizes_banner_idx ON public.roulette_prizes(banner_id);
GRANT SELECT ON public.roulette_prizes TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.roulette_prizes TO authenticated; GRANT ALL ON public.roulette_prizes TO service_role;
ALTER TABLE public.roulette_prizes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public prizes" ON public.roulette_prizes FOR SELECT TO anon USING(published);
CREATE POLICY "Member prizes" ON public.roulette_prizes FOR SELECT TO authenticated USING(published OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin create prizes" ON public.roulette_prizes FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin update prizes" ON public.roulette_prizes FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin delete prizes" ON public.roulette_prizes FOR DELETE TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.roulette_spins(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,prize_id uuid REFERENCES public.roulette_prizes(id) ON DELETE SET NULL,prize_name text NOT NULL,kind text NOT NULL,cost integer NOT NULL,spin_day date NOT NULL DEFAULT ((now() AT TIME ZONE 'UTC')::date),created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX roulette_spins_user_day_idx ON public.roulette_spins(user_id,spin_day,created_at DESC); CREATE INDEX roulette_spins_prize_idx ON public.roulette_spins(prize_id);
GRANT SELECT ON public.roulette_spins TO authenticated; GRANT ALL ON public.roulette_spins TO service_role; ALTER TABLE public.roulette_spins ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own spins" ON public.roulette_spins FOR SELECT TO authenticated USING(user_id=(select auth.uid()) AND (select public.account_mfa_ready()));
CREATE FUNCTION public.current_roulette_scope() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT CASE WHEN EXISTS(SELECT 1 FROM festivals WHERE (id='henricaco' OR name ILIKE '%henricaco%') AND active AND now()>=starts_at AND now()<ends_at) AND EXISTS(SELECT 1 FROM roulette_prizes WHERE scope='henricaco' AND published) THEN 'henricaco' ELSE 'normal' END; $$;
CREATE FUNCTION public.get_roulette_options() RETURNS SETOF public.roulette_prizes LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT p.* FROM roulette_prizes p WHERE p.published AND p.scope=public.current_roulette_scope() AND (p.kind='coins' OR (p.kind='game' AND EXISTS(SELECT 1 FROM games g WHERE g.id=p.game_id AND g.published AND NOT g.pending_update AND g.is_paid) AND NOT EXISTS(SELECT 1 FROM game_purchases gp WHERE gp.game_id=p.game_id AND gp.user_id=auth.uid())) OR (p.kind='banner' AND EXISTS(SELECT 1 FROM site_backgrounds b WHERE b.id=p.banner_id AND b.published AND (NOT b.admin_only OR public.has_role(auth.uid(),'admin')) AND (NOT b.creator_only OR public.has_role(auth.uid(),'content_creator'))))) ORDER BY p.created_at,p.id; $$;
CREATE FUNCTION public.spin_roulette() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=public.require_event_user(); bal integer; cost_fc integer; prize public.roulette_prizes%ROWTYPE; total_weight bigint; ticket double precision; BEGIN
 INSERT INTO farcoin_balances(user_id,balance) VALUES(u,0) ON CONFLICT(user_id) DO NOTHING;
 SELECT balance INTO bal FROM farcoin_balances WHERE user_id=u FOR UPDATE;
 cost_fc:=CASE WHEN EXISTS(SELECT 1 FROM roulette_spins WHERE user_id=u AND spin_day=(now() AT TIME ZONE 'UTC')::date) THEN 25 ELSE 0 END;
 IF bal<cost_fc THEN RAISE EXCEPTION 'Saldo insuficiente. Faça tarefas diárias para ganhar Farcoins.'; END IF;
 SELECT sum(weight) INTO total_weight FROM public.get_roulette_options(); IF total_weight IS NULL THEN RAISE EXCEPTION 'Não há prémios elegíveis disponíveis.'; END IF;
 ticket:=random()*total_weight;
 SELECT q.* INTO prize FROM public.get_roulette_options() q JOIN (SELECT id,sum(weight) OVER(ORDER BY created_at,id) AS cumulative FROM public.get_roulette_options()) w ON w.id=q.id WHERE w.cumulative>ticket ORDER BY w.cumulative LIMIT 1;
 IF prize.id IS NULL THEN RAISE EXCEPTION 'Não foi possível sortear o prémio.'; END IF;
 UPDATE farcoin_balances SET balance=balance-cost_fc+CASE WHEN prize.kind='coins' THEN prize.coins ELSE 0 END,updated_at=now() WHERE user_id=u RETURNING balance INTO bal;
 IF prize.kind='game' THEN INSERT INTO game_purchases(user_id,game_id,price) VALUES(u,prize.game_id,0) ON CONFLICT(user_id,game_id) DO NOTHING;
 ELSIF prize.kind='banner' THEN INSERT INTO user_banners(user_id,banner_id,quantity) VALUES(u,prize.banner_id,1) ON CONFLICT(user_id,banner_id) DO UPDATE SET quantity=user_banners.quantity+1; END IF;
 INSERT INTO roulette_spins(user_id,prize_id,prize_name,kind,cost) VALUES(u,prize.id,prize.name,prize.kind,cost_fc);
 RETURN jsonb_build_object('prize_id',prize.id,'name',prize.name,'kind',prize.kind,'balance',bal,'cost',cost_fc);
END; $$;
REVOKE ALL ON FUNCTION public.current_roulette_scope(), public.get_roulette_options(),public.spin_roulette() FROM public;
GRANT EXECUTE ON FUNCTION public.current_roulette_scope(),public.get_roulette_options() TO anon,authenticated; GRANT EXECUTE ON FUNCTION public.spin_roulette() TO authenticated;