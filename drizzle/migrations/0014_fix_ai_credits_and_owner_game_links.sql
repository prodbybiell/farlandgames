CREATE OR REPLACE FUNCTION public.consume_admin_ai_credit()
RETURNS TABLE(allowed boolean, credits_used integer, credit_limit integer, remaining integer, is_owner boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
 u uuid := public.require_event_user();
 v_owner boolean := public.has_role(u, 'owner');
 v_limit integer;
 v_used integer;
BEGIN
 IF NOT public.has_role(u, 'admin') THEN RAISE EXCEPTION 'Apenas administradores podem usar a IA Admin'; END IF;
 v_limit := CASE WHEN v_owner THEN 500 ELSE 20 END;
 INSERT INTO public.admin_ai_usage AS a(user_id, credits_used) VALUES(u,0) ON CONFLICT ON CONSTRAINT admin_ai_usage_pkey DO NOTHING;
 SELECT a.credits_used INTO v_used FROM public.admin_ai_usage AS a WHERE a.user_id=u FOR UPDATE;
 IF v_used >= v_limit THEN RETURN QUERY SELECT false,v_used,v_limit,0,v_owner; RETURN; END IF;
 UPDATE public.admin_ai_usage AS a SET credits_used=a.credits_used+1,updated_at=now() WHERE a.user_id=u RETURNING a.credits_used INTO v_used;
 RETURN QUERY SELECT true,v_used,v_limit,GREATEST(0,v_limit-v_used),v_owner;
END $$;
CREATE OR REPLACE FUNCTION public.guard_game_slug_owner() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(),'owner') THEN
  IF TG_OP='UPDATE' AND NEW.slug IS DISTINCT FROM OLD.slug THEN RAISE EXCEPTION 'Apenas Owners podem alterar o link do jogo'; END IF;
  IF TG_OP='INSERT' THEN NEW.slug := trim(both '-' from regexp_replace(lower(NEW.title),'[^a-z0-9]+','-','g')) || '-' || substr(NEW.id::text,1,8); END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER games_owner_slug BEFORE INSERT OR UPDATE ON public.games FOR EACH ROW EXECUTE FUNCTION public.guard_game_slug_owner();