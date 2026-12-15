ALTER TABLE public.user_banners ADD COLUMN quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0);
CREATE FUNCTION public.validate_banner_offer(_user_id uuid, _ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF cardinality(_ids) = 0 THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=_user_id AND public.role_rank(r.role)>=public.role_rank('content_creator'::public.app_role)) OR public.is_user_banned(_user_id) THEN RAISE EXCEPTION 'Banners exclusivos exigem Content Creator ou superior'; END IF;
  IF EXISTS (SELECT 1 FROM (SELECT id, count(*) AS amount FROM unnest(_ids) id GROUP BY id) requested LEFT JOIN public.user_banners ub ON ub.user_id=_user_id AND ub.banner_id=requested.id LEFT JOIN public.site_backgrounds b ON b.id=requested.id WHERE requested.id IS NULL OR ub.quantity IS NULL OR ub.quantity<requested.amount OR NOT b.published OR NOT b.creator_only OR b.admin_only) THEN RAISE EXCEPTION 'Quantidade de banners exclusivos indisponível'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.validate_banner_offer(uuid,uuid[]) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.transfer_banner_copies(_from uuid, _to uuid, _ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE item record;
BEGIN
  FOR item IN SELECT id, count(*)::integer AS amount FROM unnest(_ids) id GROUP BY id ORDER BY id LOOP
    IF (SELECT quantity FROM public.user_banners WHERE user_id=_from AND banner_id=item.id) = item.amount THEN
      DELETE FROM public.user_banners WHERE user_id=_from AND banner_id=item.id;
    ELSE
      UPDATE public.user_banners SET quantity=quantity-item.amount WHERE user_id=_from AND banner_id=item.id;
    END IF;
    INSERT INTO public.user_banners(user_id,banner_id,quantity) VALUES (_to,item.id,item.amount) ON CONFLICT(user_id,banner_id) DO UPDATE SET quantity=public.user_banners.quantity+EXCLUDED.quantity;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.transfer_banner_copies(uuid,uuid,uuid[]) FROM PUBLIC,anon,authenticated;
DO $migration$
DECLARE original text; changed text;
BEGIN
  SELECT pg_get_functiondef('public.create_trade(text,integer,integer,uuid[],uuid[],uuid[],uuid[],text)'::regprocedure) INTO original;
  changed := replace(original, 'v_sb uuid[] := COALESCE(ARRAY(SELECT DISTINCT x FROM unnest(COALESCE(_sender_banner_ids, ''{}'')) AS x), ''{}'');', 'v_sb uuid[] := COALESCE(_sender_banner_ids, ''{}'');');
  changed := replace(changed, 'v_rb uuid[] := COALESCE(ARRAY(SELECT DISTINCT x FROM unnest(COALESCE(_recipient_banner_ids, ''{}'')) AS x), ''{}'');', 'v_rb uuid[] := COALESCE(_recipient_banner_ids, ''{}'');');
  changed := regexp_replace(changed, '-- Check sender owns all offered exclusive banners.*?  INSERT INTO public.trades', 'PERFORM public.validate_banner_offer(u, v_sb); PERFORM public.validate_banner_offer(v_recipient, v_rb); IF cardinality(v_sb)>0 OR cardinality(v_rb)>0 THEN IF NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=u AND public.role_rank(r.role)>=3) OR NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=v_recipient AND public.role_rank(r.role)>=3) THEN RAISE EXCEPTION ''Banners exclusivos exigem Content Creator ou superior''; END IF; END IF; INSERT INTO public.trades', 's');
  IF changed=original OR position('PERFORM public.validate_banner_offer(u, v_sb)' in changed)=0 THEN RAISE EXCEPTION 'Trade upgrade mismatch'; END IF;
  EXECUTE changed;
  SELECT pg_get_functiondef('public.accept_trade(uuid)'::regprocedure) INTO original;
  changed := regexp_replace(original, '-- Re-verify exclusive banner ownership.*?  -- Execute Farcoins transfer', 'PERFORM public.validate_banner_offer(t.sender_id, t.sender_banner_ids); PERFORM public.validate_banner_offer(t.recipient_id, t.recipient_banner_ids); IF cardinality(t.sender_banner_ids)>0 OR cardinality(t.recipient_banner_ids)>0 THEN IF NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=t.sender_id AND public.role_rank(r.role)>=3) OR NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=t.recipient_id AND public.role_rank(r.role)>=3) THEN RAISE EXCEPTION ''Banners exclusivos exigem Content Creator ou superior''; END IF; END IF; -- Execute Farcoins transfer', 's');
  changed := regexp_replace(changed, '-- Execute exclusive banners transfer.*?  UPDATE public.trades SET status', 'PERFORM public.transfer_banner_copies(t.sender_id,t.recipient_id,t.sender_banner_ids); PERFORM public.transfer_banner_copies(t.recipient_id,t.sender_id,t.recipient_banner_ids); UPDATE public.trades SET status', 's');
  IF changed=original OR position('PERFORM public.transfer_banner_copies' in changed)=0 THEN RAISE EXCEPTION 'Acceptance upgrade mismatch'; END IF;
  EXECUTE changed;
  SELECT pg_get_functiondef('public.get_trade_inventory(text)'::regprocedure) INTO original;
  changed := replace(original, '''image_path'', b.image_path)', '''image_path'', b.image_path, ''quantity'', ub.quantity)');
  IF changed=original THEN RAISE EXCEPTION 'Inventory upgrade mismatch'; END IF;
  EXECUTE changed;
END $migration$;
CREATE FUNCTION public.admin_grant_banner_copies(_username text, _banner_id uuid, _quantity integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor uuid:=public.require_event_user(); target uuid;
BEGIN
  IF NOT public.has_role(actor,'admin'::public.app_role) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF _quantity IS NULL OR _quantity<1 OR _quantity>10000 THEN RAISE EXCEPTION 'Quantidade inválida (1–10000)'; END IF;
  SELECT p.user_id INTO target FROM public.profiles p WHERE lower(p.username)=lower(btrim(_username));
  IF target IS NULL OR public.is_user_banned(target) OR NOT EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=target AND public.role_rank(r.role)>=3) THEN RAISE EXCEPTION 'Escolha um Content Creator ou superior não banido'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.site_backgrounds b WHERE b.id=_banner_id AND b.published AND b.creator_only AND NOT b.admin_only) THEN RAISE EXCEPTION 'Banner exclusivo não disponível'; END IF;
  INSERT INTO public.farcoin_balances(user_id,balance) VALUES(target,0) ON CONFLICT DO NOTHING;
  PERFORM 1 FROM public.farcoin_balances WHERE user_id=target FOR UPDATE;
  INSERT INTO public.creator_banner_claims(user_id,banner_id) VALUES(target,_banner_id) ON CONFLICT DO NOTHING;
  INSERT INTO public.user_banners(user_id,banner_id,quantity) VALUES(target,_banner_id,_quantity) ON CONFLICT(user_id,banner_id) DO UPDATE SET quantity=public.user_banners.quantity+EXCLUDED.quantity;
  INSERT INTO public.moderation_logs(actor_id,action,target_user_id,details) VALUES(actor,'grant_banner_copies',target,jsonb_build_object('banner_id',_banner_id,'quantity',_quantity));
END $$;
REVOKE ALL ON FUNCTION public.admin_grant_banner_copies(text,uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_grant_banner_copies(text,uuid,integer) TO authenticated,service_role;