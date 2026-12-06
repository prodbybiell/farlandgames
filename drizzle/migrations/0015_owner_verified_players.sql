CREATE TABLE public.user_verifications(user_id uuid PRIMARY KEY REFERENCES public.profiles(user_id) ON DELETE CASCADE, assigned_by uuid NOT NULL, assigned_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.user_verifications TO anon, authenticated;
GRANT ALL ON public.user_verifications TO service_role;
ALTER TABLE public.user_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY verifications_public_read ON public.user_verifications FOR SELECT TO anon, authenticated USING (true);
CREATE OR REPLACE FUNCTION public.get_user_verification(_username text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_verifications v JOIN public.profiles p ON p.user_id=v.user_id WHERE lower(p.username)=lower(_username)) $$;
GRANT EXECUTE ON FUNCTION public.get_user_verification(text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.owner_set_verification(_target_user_id uuid, _verified boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid := public.require_event_user();
BEGIN
 IF NOT public.has_role(u,'owner') THEN RAISE EXCEPTION 'Apenas Owners podem atribuir verificados'; END IF;
 IF _verified THEN INSERT INTO public.user_verifications(user_id,assigned_by) VALUES(_target_user_id,u) ON CONFLICT(user_id) DO NOTHING;
 ELSE DELETE FROM public.user_verifications WHERE user_id=_target_user_id; END IF;
 INSERT INTO public.moderation_logs(actor_id,action,target_user_id,details) VALUES(u,'set_verification',_target_user_id,jsonb_build_object('verified',_verified));
END $$;
REVOKE EXECUTE ON FUNCTION public.owner_set_verification(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_set_verification(uuid,boolean) TO authenticated, service_role;