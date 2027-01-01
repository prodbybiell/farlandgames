CREATE TABLE public.user_blocks (
  blocker_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
CREATE INDEX user_blocks_blocked_blocker_idx ON public.user_blocks (blocked_id, blocker_id);
GRANT SELECT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own blocks" ON public.user_blocks FOR SELECT TO authenticated USING (blocker_id = (select auth.uid()));
CREATE POLICY "Users remove their own blocks" ON public.user_blocks FOR DELETE TO authenticated USING (blocker_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.assert_users_not_blocked(_first uuid, _second uuid)
RETURNS void
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF _first IS NULL OR _second IS NULL OR EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE (blocker_id = _first AND blocked_id = _second)
       OR (blocker_id = _second AND blocked_id = _first)
  ) THEN
    RAISE EXCEPTION 'Esta interação não está disponível entre estas contas';
  END IF;
END;
$function$;
REVOKE ALL ON FUNCTION public.assert_users_not_blocked(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.assert_users_not_blocked(uuid, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_user_block(_blocked_id uuid, _blocked boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  u uuid := public.require_event_user();
BEGIN
  IF _blocked_id IS NULL OR _blocked_id = u OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = _blocked_id) THEN
    RAISE EXCEPTION 'Perfil inválido';
  END IF;
  IF NOT _blocked THEN
    DELETE FROM public.user_blocks WHERE blocker_id = u AND blocked_id = _blocked_id;
    RETURN;
  END IF;
  INSERT INTO public.user_blocks(blocker_id, blocked_id) VALUES (u, _blocked_id) ON CONFLICT DO NOTHING;
  DELETE FROM public.friendships
    WHERE least(requester_id, recipient_id) = least(u, _blocked_id)
      AND greatest(requester_id, recipient_id) = greatest(u, _blocked_id);
  UPDATE public.game_invites SET status = 'declined', responded_at = now()
    WHERE status = 'pending'
      AND least(sender_id, recipient_id) = least(u, _blocked_id)
      AND greatest(sender_id, recipient_id) = greatest(u, _blocked_id);
  UPDATE public.voice_calls
    SET status = CASE WHEN status = 'ringing' THEN 'declined' ELSE 'ended' END, ended_at = now()
    WHERE status IN ('ringing', 'active')
      AND least(caller_id, recipient_id) = least(u, _blocked_id)
      AND greatest(caller_id, recipient_id) = greatest(u, _blocked_id);
END;
$function$;
REVOKE ALL ON FUNCTION public.set_user_block(uuid, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_user_block(uuid, boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_friendship_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
BEGIN PERFORM public.assert_users_not_blocked(NEW.requester_id, NEW.recipient_id); RETURN NEW; END;
$function$;
CREATE OR REPLACE FUNCTION public.guard_friend_message_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
BEGIN PERFORM public.assert_users_not_blocked(NEW.sender_id, NEW.recipient_id); RETURN NEW; END;
$function$;
CREATE OR REPLACE FUNCTION public.guard_game_invite_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
BEGIN PERFORM public.assert_users_not_blocked(NEW.sender_id, NEW.recipient_id); RETURN NEW; END;
$function$;
CREATE OR REPLACE FUNCTION public.guard_voice_call_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
BEGIN PERFORM public.assert_users_not_blocked(NEW.caller_id, NEW.recipient_id); RETURN NEW; END;
$function$;
CREATE OR REPLACE FUNCTION public.guard_trade_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
BEGIN PERFORM public.assert_users_not_blocked(NEW.sender_id, NEW.recipient_id); RETURN NEW; END;
$function$;
CREATE OR REPLACE FUNCTION public.guard_voice_signal_block() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $function$
DECLARE c public.voice_calls%ROWTYPE;
BEGIN
  SELECT * INTO c FROM public.voice_calls WHERE id = NEW.call_id;
  PERFORM public.assert_users_not_blocked(c.caller_id, c.recipient_id);
  RETURN NEW;
END;
$function$;

CREATE TRIGGER friendships_block_guard BEFORE INSERT OR UPDATE ON public.friendships FOR EACH ROW EXECUTE FUNCTION public.guard_friendship_block();
CREATE TRIGGER friend_messages_block_guard BEFORE INSERT ON public.friend_messages FOR EACH ROW EXECUTE FUNCTION public.guard_friend_message_block();
CREATE TRIGGER game_invites_block_guard BEFORE INSERT ON public.game_invites FOR EACH ROW EXECUTE FUNCTION public.guard_game_invite_block();
CREATE TRIGGER voice_calls_block_guard BEFORE INSERT ON public.voice_calls FOR EACH ROW EXECUTE FUNCTION public.guard_voice_call_block();
CREATE TRIGGER trades_block_guard BEFORE INSERT ON public.trades FOR EACH ROW EXECUTE FUNCTION public.guard_trade_block();
CREATE TRIGGER voice_signals_block_guard BEFORE INSERT ON public.voice_signals FOR EACH ROW EXECUTE FUNCTION public.guard_voice_signal_block();