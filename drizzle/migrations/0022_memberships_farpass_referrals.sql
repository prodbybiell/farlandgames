CREATE FUNCTION public.get_my_roulette_status() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user(); BEGIN RETURN jsonb_build_object('spins_today',(SELECT count(*) FROM roulette_spins WHERE user_id=u AND spin_day=(now() AT TIME ZONE 'UTC')::date)); END; $$;
REVOKE ALL ON FUNCTION public.get_my_roulette_status() FROM public; GRANT EXECUTE ON FUNCTION public.get_my_roulette_status() TO authenticated;
CREATE TABLE public.memberships(user_id uuid NOT NULL,plan text NOT NULL CHECK(plan IN('vip','premium')),purchased_at timestamptz NOT NULL DEFAULT now(),cancelled_at timestamptz,PRIMARY KEY(user_id,plan));
CREATE TABLE public.membership_claims(user_id uuid NOT NULL,plan text NOT NULL,claim_month date NOT NULL,amount integer NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,plan,claim_month));
GRANT SELECT ON public.memberships,public.membership_claims TO authenticated; GRANT ALL ON public.memberships,public.membership_claims TO service_role;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY; ALTER TABLE public.membership_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own memberships" ON public.memberships FOR SELECT TO authenticated USING(user_id=(select auth.uid()) AND (select public.account_mfa_ready()));
CREATE POLICY "Own membership claims" ON public.membership_claims FOR SELECT TO authenticated USING(user_id=(select auth.uid()) AND (select public.account_mfa_ready()));
CREATE FUNCTION public.buy_membership(_plan text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user();cost_fc integer;bal integer; BEGIN cost_fc:=CASE _plan WHEN 'vip' THEN 6000 WHEN 'premium' THEN 3000 ELSE NULL END; IF cost_fc IS NULL THEN RAISE EXCEPTION 'Plano inválido'; END IF;
 INSERT INTO farcoin_balances(user_id,balance) VALUES(u,0) ON CONFLICT(user_id) DO NOTHING; SELECT balance INTO bal FROM farcoin_balances WHERE user_id=u FOR UPDATE;
 IF EXISTS(SELECT 1 FROM memberships WHERE user_id=u AND plan=_plan AND cancelled_at IS NULL) THEN RETURN; END IF;
 IF bal<cost_fc THEN RAISE EXCEPTION 'Saldo insuficiente. Faça tarefas diárias para ganhar Farcoins.'; END IF;
 UPDATE farcoin_balances SET balance=balance-cost_fc,updated_at=now() WHERE user_id=u;
 INSERT INTO memberships(user_id,plan) VALUES(u,_plan) ON CONFLICT(user_id,plan) DO UPDATE SET purchased_at=now(),cancelled_at=NULL;
END; $$;
CREATE FUNCTION public.cancel_membership(_plan text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user(); BEGIN PERFORM 1 FROM farcoin_balances WHERE user_id=u FOR UPDATE; UPDATE memberships SET cancelled_at=now() WHERE user_id=u AND plan=_plan AND cancelled_at IS NULL; END; $$;
CREATE FUNCTION public.claim_membership_reward(_plan text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user();amount_fc integer;bal integer;m date:=(date_trunc('month',now() AT TIME ZONE 'UTC'))::date; BEGIN
 amount_fc:=CASE _plan WHEN 'vip' THEN 5000 WHEN 'premium' THEN 2500 ELSE NULL END; IF amount_fc IS NULL THEN RAISE EXCEPTION 'Plano inválido'; END IF;
 INSERT INTO farcoin_balances(user_id,balance) VALUES(u,0) ON CONFLICT(user_id) DO NOTHING; SELECT balance INTO bal FROM farcoin_balances WHERE user_id=u FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM memberships WHERE user_id=u AND plan=_plan AND cancelled_at IS NULL) THEN RAISE EXCEPTION 'Plano inativo'; END IF;
 INSERT INTO membership_claims(user_id,plan,claim_month,amount) VALUES(u,_plan,m,amount_fc) ON CONFLICT DO NOTHING;
 IF FOUND THEN UPDATE farcoin_balances SET balance=balance+amount_fc,updated_at=now() WHERE user_id=u RETURNING balance INTO bal; END IF; RETURN bal;
END; $$;
CREATE TABLE public.farpass_rewards(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),season_month date NOT NULL DEFAULT date_trunc('month',now() AT TIME ZONE 'UTC')::date,level integer NOT NULL CHECK(level>0 AND level<=1000),premium boolean NOT NULL DEFAULT false,name text NOT NULL,kind text NOT NULL CHECK(kind IN('coins','game','banner')),coins integer NOT NULL DEFAULT 0 CHECK(coins>=0 AND coins<=1000000),game_id uuid REFERENCES public.games(id),banner_id uuid REFERENCES public.site_backgrounds(id),published boolean NOT NULL DEFAULT false,UNIQUE(season_month,level,premium),CHECK((kind='coins' AND coins>0 AND game_id IS NULL AND banner_id IS NULL) OR (kind='game' AND game_id IS NOT NULL AND banner_id IS NULL AND coins=0) OR (kind='banner' AND banner_id IS NOT NULL AND game_id IS NULL AND coins=0)));
CREATE INDEX farpass_rewards_game_idx ON public.farpass_rewards(game_id); CREATE INDEX farpass_rewards_banner_idx ON public.farpass_rewards(banner_id);
GRANT SELECT ON public.farpass_rewards TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.farpass_rewards TO authenticated; GRANT ALL ON public.farpass_rewards TO service_role; ALTER TABLE public.farpass_rewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Farpass" ON public.farpass_rewards FOR SELECT TO anon USING(published);
CREATE POLICY "Member Farpass" ON public.farpass_rewards FOR SELECT TO authenticated USING(published OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin create Farpass" ON public.farpass_rewards FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin update Farpass" ON public.farpass_rewards FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admin delete Farpass" ON public.farpass_rewards FOR DELETE TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.farpass_claims(user_id uuid NOT NULL,reward_id uuid NOT NULL REFERENCES public.farpass_rewards(id),created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,reward_id)); CREATE INDEX farpass_claims_reward_idx ON public.farpass_claims(reward_id);
GRANT SELECT ON public.farpass_claims TO authenticated; GRANT ALL ON public.farpass_claims TO service_role; ALTER TABLE public.farpass_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own Farpass claims" ON public.farpass_claims FOR SELECT TO authenticated USING(user_id=(select auth.uid()) AND (select public.account_mfa_ready()));
CREATE FUNCTION public.deliver_site_reward(_user uuid,_kind text,_coins integer,_game uuid,_banner uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF _kind='coins' THEN INSERT INTO farcoin_balances(user_id,balance) VALUES(_user,_coins) ON CONFLICT(user_id) DO UPDATE SET balance=farcoin_balances.balance+_coins,updated_at=now();
 ELSIF _kind='game' THEN IF NOT EXISTS(SELECT 1 FROM games WHERE id=_game AND published AND NOT pending_update) THEN RAISE EXCEPTION 'Jogo indisponível'; END IF; INSERT INTO game_purchases(user_id,game_id,price) VALUES(_user,_game,0) ON CONFLICT DO NOTHING;
 ELSIF _kind='banner' THEN IF NOT EXISTS(SELECT 1 FROM site_backgrounds WHERE id=_banner AND published AND (NOT admin_only OR public.has_role(_user,'admin')) AND (NOT creator_only OR public.has_role(_user,'content_creator'))) THEN RAISE EXCEPTION 'Banner indisponível para esta conta'; END IF; INSERT INTO user_banners(user_id,banner_id,quantity) VALUES(_user,_banner,1) ON CONFLICT(user_id,banner_id) DO UPDATE SET quantity=user_banners.quantity+1;
 ELSE RAISE EXCEPTION 'Prémio inválido'; END IF;
END; $$;
REVOKE ALL ON FUNCTION public.deliver_site_reward(uuid,text,integer,uuid,uuid) FROM public,anon,authenticated;
CREATE FUNCTION public.get_my_farpass() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user();m timestamptz:=date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'; BEGIN RETURN jsonb_build_object('level',(SELECT count(*) FROM task_completions WHERE user_id=u AND completed_at>=m),'premium',EXISTS(SELECT 1 FROM memberships WHERE user_id=u AND plan='premium' AND cancelled_at IS NULL),'claims',coalesce((SELECT jsonb_agg(reward_id) FROM farpass_claims WHERE user_id=u),'[]'::jsonb),'month',m); END; $$;
CREATE FUNCTION public.claim_farpass_reward(_reward_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user();r public.farpass_rewards%ROWTYPE;lvl bigint;m date:=date_trunc('month',now() AT TIME ZONE 'UTC')::date; BEGIN
 INSERT INTO farcoin_balances(user_id,balance) VALUES(u,0) ON CONFLICT(user_id) DO NOTHING; PERFORM 1 FROM farcoin_balances WHERE user_id=u FOR UPDATE;
 SELECT * INTO r FROM farpass_rewards WHERE id=_reward_id AND published AND season_month=m FOR SHARE; IF r.id IS NULL THEN RAISE EXCEPTION 'Recompensa indisponível'; END IF;
 SELECT count(*) INTO lvl FROM task_completions WHERE user_id=u AND completed_at>=m::timestamp AT TIME ZONE 'UTC'; IF lvl<r.level THEN RAISE EXCEPTION 'Conclua mais tarefas diárias'; END IF;
 IF r.premium AND NOT EXISTS(SELECT 1 FROM memberships WHERE user_id=u AND plan='premium' AND cancelled_at IS NULL) THEN RAISE EXCEPTION 'Premium necessário'; END IF;
 INSERT INTO farpass_claims(user_id,reward_id) VALUES(u,r.id) ON CONFLICT DO NOTHING; IF FOUND THEN PERFORM public.deliver_site_reward(u,r.kind,r.coins,r.game_id,r.banner_id); END IF;
END; $$;
CREATE TABLE public.referral_codes(user_id uuid PRIMARY KEY,code uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.referrals(invitee_id uuid PRIMARY KEY,inviter_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),confirmed_at timestamptz,rewarded_at timestamptz,game_id uuid REFERENCES public.games(id),CHECK(invitee_id<>inviter_id)); CREATE INDEX referrals_inviter_date_idx ON public.referrals(inviter_id,created_at DESC); CREATE INDEX referrals_game_idx ON public.referrals(game_id);
GRANT SELECT ON public.referral_codes,public.referrals TO authenticated; GRANT ALL ON public.referral_codes,public.referrals TO service_role; ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY; ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own referral code" ON public.referral_codes FOR SELECT TO authenticated USING(user_id=(select auth.uid()) AND (select public.account_mfa_ready()));
CREATE POLICY "Own referrals" ON public.referrals FOR SELECT TO authenticated USING(inviter_id=(select auth.uid()) AND (select public.account_mfa_ready()));
CREATE FUNCTION public.get_my_referral_code() RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user();c uuid; BEGIN INSERT INTO referral_codes(user_id) VALUES(u) ON CONFLICT DO NOTHING; SELECT code INTO c FROM referral_codes WHERE user_id=u; RETURN c; END; $$;
CREATE FUNCTION public.claim_referral_rewards() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE u uuid:=public.require_event_user();r record;g uuid;n integer:=0; BEGIN
 INSERT INTO farcoin_balances(user_id,balance) VALUES(u,0) ON CONFLICT DO NOTHING; PERFORM 1 FROM farcoin_balances WHERE user_id=u FOR UPDATE;
 FOR r IN SELECT invitee_id FROM referrals WHERE inviter_id=u AND confirmed_at IS NOT NULL AND rewarded_at IS NULL ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED LOOP
 SELECT id INTO g FROM games WHERE published AND NOT pending_update AND is_paid AND NOT EXISTS(SELECT 1 FROM game_purchases WHERE user_id=u AND game_id=games.id) ORDER BY random() LIMIT 1;
 IF g IS NULL THEN EXIT; END IF;
 PERFORM public.deliver_site_reward(u,'game',0,g,NULL); PERFORM public.deliver_site_reward(u,'coins',1000,NULL,NULL);
 UPDATE referrals SET rewarded_at=now(),game_id=g WHERE invitee_id=r.invitee_id; n:=n+1;
 END LOOP; RETURN n;
END; $$;
CREATE FUNCTION public.capture_confirmed_referral() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE c text;inviter uuid;g uuid; BEGIN
 IF TG_OP='INSERT' THEN c:=NEW.raw_user_meta_data->>'referral_code'; IF c IS NOT NULL AND c ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN SELECT user_id INTO inviter FROM public.referral_codes WHERE code=c::uuid; IF inviter IS NOT NULL AND inviter<>NEW.id THEN INSERT INTO public.referrals(invitee_id,inviter_id) VALUES(NEW.id,inviter) ON CONFLICT DO NOTHING; END IF; END IF; END IF;
 IF NEW.email_confirmed_at IS NOT NULL THEN UPDATE public.referrals SET confirmed_at=NEW.email_confirmed_at WHERE invitee_id=NEW.id AND confirmed_at IS NULL RETURNING inviter_id INTO inviter;
 IF inviter IS NOT NULL AND NOT public.is_user_banned(inviter) AND NOT public.is_user_banned(NEW.id) THEN
 INSERT INTO public.farcoin_balances(user_id,balance) VALUES(inviter,0) ON CONFLICT DO NOTHING; PERFORM 1 FROM public.farcoin_balances WHERE user_id=inviter FOR UPDATE;
 SELECT id INTO g FROM public.games WHERE published AND NOT pending_update AND is_paid AND NOT EXISTS(SELECT 1 FROM public.game_purchases WHERE user_id=inviter AND game_id=games.id) ORDER BY random() LIMIT 1;
 IF g IS NOT NULL THEN INSERT INTO public.game_purchases(user_id,game_id,price) VALUES(inviter,g,0) ON CONFLICT DO NOTHING; UPDATE public.farcoin_balances SET balance=balance+1000,updated_at=now() WHERE user_id=inviter; UPDATE public.referrals SET rewarded_at=now(),game_id=g WHERE invitee_id=NEW.id; END IF;
 END IF; END IF; RETURN NEW;
END; $$;
CREATE TRIGGER capture_referral_on_signup AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.capture_confirmed_referral();
CREATE TRIGGER reward_referral_on_confirmation AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.capture_confirmed_referral();
REVOKE ALL ON FUNCTION public.buy_membership(text),public.cancel_membership(text),public.claim_membership_reward(text),public.get_my_farpass(),public.claim_farpass_reward(uuid),public.get_my_referral_code(),public.claim_referral_rewards(),public.capture_confirmed_referral() FROM public;
GRANT EXECUTE ON FUNCTION public.buy_membership(text),public.cancel_membership(text),public.claim_membership_reward(text),public.get_my_farpass(),public.claim_farpass_reward(uuid),public.get_my_referral_code(),public.claim_referral_rewards() TO authenticated;