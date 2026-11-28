CREATE OR REPLACE FUNCTION public.is_user_banned(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN _user_id IS NULL THEN false
    WHEN NOT (_user_id = auth.uid() OR auth.role() = 'service_role') THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.user_bans
      WHERE user_id = _user_id
        AND revoked_at IS NULL
        AND (expires_at IS NULL OR expires_at > now())
    )
  END
$$;

REVOKE EXECUTE ON FUNCTION public.guard_profile() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_chat_message() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_game_submission() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_role() FROM public, anon, authenticated;