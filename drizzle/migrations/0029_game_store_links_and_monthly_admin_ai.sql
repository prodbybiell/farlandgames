ALTER TABLE public.games ADD COLUMN play_store_url text NOT NULL DEFAULT '', ADD COLUMN app_store_url text NOT NULL DEFAULT '';
ALTER TABLE public.game_submissions ADD COLUMN play_store_url text NOT NULL DEFAULT '', ADD COLUMN app_store_url text NOT NULL DEFAULT '';
ALTER TABLE public.games ADD CONSTRAINT games_play_store_url_check CHECK(play_store_url='' OR play_store_url ~ '^https://play\.google\.com/store/apps/details\?'), ADD CONSTRAINT games_app_store_url_check CHECK(app_store_url='' OR app_store_url ~ '^https://apps\.apple\.com/');
ALTER TABLE public.game_submissions ADD CONSTRAINT submissions_play_store_url_check CHECK(play_store_url='' OR play_store_url ~ '^https://play\.google\.com/store/apps/details\?'), ADD CONSTRAINT submissions_app_store_url_check CHECK(app_store_url='' OR app_store_url ~ '^https://apps\.apple\.com/');
CREATE OR REPLACE FUNCTION public.review_game_submission(_submission_id uuid, _approve boolean) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE s public.game_submissions; gid uuid;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 SELECT * INTO s FROM public.game_submissions WHERE id=_submission_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Submission not found'; END IF;
 gid=s.game_id;
 IF _approve THEN
  IF gid IS NULL THEN
   INSERT INTO public.games(title,description,category,categories,thumbnail_url,source_type,source_url,slug,created_by,author_name,published,orientation,engine,developer,publisher,release_year,multiplayer,mobile_support,difficulty,game_modes,how_to_play,controls,pro_tips,folder_path,folder_entry,update_version,play_store_url,app_store_url)
   VALUES(s.title,s.description,s.category,s.categories,s.thumbnail_url,s.source_type,s.source_url,regexp_replace(lower(s.title),'[^a-z0-9]+','-','g')||'-'||left(s.id::text,8),s.user_id,s.author_name,true,s.orientation,s.engine,s.developer,s.publisher,s.release_year,s.multiplayer,s.mobile_support,s.difficulty,s.game_modes,s.how_to_play,s.controls,s.pro_tips,s.folder_path,s.folder_entry,s.update_version,s.play_store_url,s.app_store_url) RETURNING id INTO gid;
  ELSE
   UPDATE public.games SET title=s.title,description=s.description,category=s.category,categories=s.categories,thumbnail_url=s.thumbnail_url,source_type=s.source_type,source_url=s.source_url,author_name=s.author_name,published=true,updated_at=now(),orientation=s.orientation,engine=s.engine,developer=s.developer,publisher=s.publisher,release_year=s.release_year,multiplayer=s.multiplayer,mobile_support=s.mobile_support,difficulty=s.difficulty,game_modes=s.game_modes,how_to_play=s.how_to_play,controls=s.controls,pro_tips=s.pro_tips,folder_path=s.folder_path,folder_entry=s.folder_entry,update_version=s.update_version,play_store_url=s.play_store_url,app_store_url=s.app_store_url WHERE id=gid;
  END IF;
 ELSE UPDATE public.games SET published=false WHERE id=gid;
 END IF;
 UPDATE public.game_submissions SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,game_id=gid WHERE id=s.id;
 RETURN gid;
END $$;
ALTER TABLE public.admin_ai_usage ADD COLUMN usage_month date NOT NULL DEFAULT date_trunc('month',now() AT TIME ZONE 'UTC')::date;
UPDATE public.admin_ai_usage SET usage_month=date_trunc('month',updated_at AT TIME ZONE 'UTC')::date;
CREATE OR REPLACE FUNCTION public.consume_admin_ai_credit() RETURNS TABLE(allowed boolean,credits_used integer,credit_limit integer,remaining integer,is_owner boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid := public.require_event_user(); v_owner boolean := public.has_role(u,'owner'); v_limit integer; v_used integer; v_month date := date_trunc('month',now() AT TIME ZONE 'UTC')::date;
BEGIN
 IF NOT public.has_role(u,'admin') THEN RAISE EXCEPTION 'Apenas administradores podem usar a IA Admin'; END IF;
 v_limit := CASE WHEN v_owner THEN 500 ELSE 20 END;
 INSERT INTO public.admin_ai_usage AS a(user_id,credits_used,usage_month) VALUES(u,0,v_month) ON CONFLICT ON CONSTRAINT admin_ai_usage_pkey DO NOTHING;
 SELECT a.credits_used INTO v_used FROM public.admin_ai_usage AS a WHERE a.user_id=u FOR UPDATE;
 UPDATE public.admin_ai_usage AS a SET credits_used=0,usage_month=v_month,updated_at=now() WHERE a.user_id=u AND a.usage_month<>v_month;
 SELECT a.credits_used INTO v_used FROM public.admin_ai_usage AS a WHERE a.user_id=u;
 IF v_used>=v_limit THEN RETURN QUERY SELECT false,v_used,v_limit,0,v_owner; RETURN; END IF;
 UPDATE public.admin_ai_usage AS a SET credits_used=a.credits_used+1,updated_at=now() WHERE a.user_id=u RETURNING a.credits_used INTO v_used;
 RETURN QUERY SELECT true,v_used,v_limit,GREATEST(0,v_limit-v_used),v_owner;
END $$;
CREATE OR REPLACE FUNCTION public.get_my_admin_ai_credits() RETURNS TABLE(credits_used integer,credit_limit integer,remaining integer,is_owner boolean) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); v_owner boolean; v_limit integer; v_used integer:=0;
BEGIN
 IF u IS NULL OR public.is_user_banned(u) OR NOT public.has_role(u,'admin') THEN RETURN; END IF;
 v_owner:=public.has_role(u,'owner'); v_limit:=CASE WHEN v_owner THEN 500 ELSE 20 END;
 SELECT CASE WHEN a.usage_month=date_trunc('month',now() AT TIME ZONE 'UTC')::date THEN a.credits_used ELSE 0 END INTO v_used FROM public.admin_ai_usage a WHERE a.user_id=u;
 v_used:=COALESCE(v_used,0);
 RETURN QUERY SELECT v_used,v_limit,GREATEST(0,v_limit-v_used),v_owner;
END $$;
CREATE OR REPLACE FUNCTION public.refund_admin_ai_credit(_user_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$ BEGIN
 UPDATE public.admin_ai_usage SET credits_used=GREATEST(0,credits_used-1),updated_at=now() WHERE user_id=_user_id AND usage_month=date_trunc('month',now() AT TIME ZONE 'UTC')::date;
END $$;