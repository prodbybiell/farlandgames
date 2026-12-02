ALTER TABLE public.achievements
  ADD COLUMN IF NOT EXISTS target_count integer NOT NULL DEFAULT 1;

ALTER TABLE public.achievements
  DROP CONSTRAINT IF EXISTS achievements_target_count_check;
ALTER TABLE public.achievements
  ADD CONSTRAINT achievements_target_count_check CHECK (target_count >= 1);

ALTER TABLE public.achievements
  DROP CONSTRAINT IF EXISTS achievements_action_check;
ALTER TABLE public.achievements
  ADD CONSTRAINT achievements_action_check CHECK (
    action = ANY (ARRAY[
      'buy_farcoins', 'first_task', 'buy_game', 'festival_challenge',
      'account_created', 'set_avatar', 'account_days', 'games_played',
      'favorites_count', 'chat_messages', 'game_chat_messages', 'game_chats_joined',
      'farcoins_balance', 'challenge_entries', 'festival_votes', 'codes_redeemed',
      'friends_count', 'support_creator', 'submissions_sent', 'submissions_approved',
      'achievements_unlocked'
    ]::text[])
  );

CREATE OR REPLACE FUNCTION public.award_action_achievement()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  action_key text;
  u uuid := NEW.user_id;
  metric integer := 0;
BEGIN
  IF TG_TABLE_NAME = 'task_completions' THEN
    action_key := 'first_task';
    SELECT count(*)::integer INTO metric FROM public.task_completions WHERE user_id = u;
  ELSIF TG_TABLE_NAME = 'farcoin_orders' THEN
    action_key := 'buy_farcoins';
    SELECT count(*)::integer INTO metric FROM public.farcoin_orders WHERE user_id = u;
  ELSIF TG_TABLE_NAME = 'game_purchases' THEN
    IF NEW.price <= 0 THEN RETURN NEW; END IF;
    action_key := 'buy_game';
    SELECT count(*)::integer INTO metric FROM public.game_purchases WHERE user_id = u AND price > 0;
  ELSE
    IF NEW.status <> 'completed' THEN RETURN NEW; END IF;
    action_key := 'festival_challenge';
    SELECT count(*)::integer INTO metric FROM public.challenge_entries WHERE user_id = u AND status = 'completed';
  END IF;

  INSERT INTO public.user_achievements(user_id, achievement_id)
  SELECT u, id FROM public.achievements
  WHERE published AND action = action_key AND target_count <= metric
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.refresh_user_achievements()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  u uuid := public.require_event_user();
  c_tasks integer := 0;
  c_orders integer := 0;
  c_purchases integer := 0;
  c_challenges integer := 0;
  c_entries integer := 0;
  c_favorites integer := 0;
  c_chat integer := 0;
  c_game_chat integer := 0;
  c_game_chats integer := 0;
  c_balance integer := 0;
  c_votes integer := 0;
  c_codes integer := 0;
  c_friends integer := 0;
  c_creator integer := 0;
  c_subs integer := 0;
  c_subs_ok integer := 0;
  c_played integer := 0;
  c_avatar integer := 0;
  c_days integer := 0;
  c_unlocked integer := 0;
BEGIN
  SELECT count(*)::integer INTO c_tasks FROM public.task_completions WHERE user_id = u;
  SELECT count(*)::integer INTO c_orders FROM public.farcoin_orders WHERE user_id = u;
  SELECT count(*)::integer INTO c_purchases FROM public.game_purchases WHERE user_id = u AND price > 0;
  SELECT count(*)::integer INTO c_challenges FROM public.challenge_entries WHERE user_id = u AND status = 'completed';
  SELECT count(*)::integer INTO c_entries FROM public.challenge_entries WHERE user_id = u;
  SELECT count(*)::integer INTO c_favorites FROM public.game_favorites WHERE user_id = u;
  SELECT count(*)::integer INTO c_chat FROM public.chat_messages WHERE user_id = u;
  SELECT count(*)::integer INTO c_game_chat FROM public.chat_messages WHERE user_id = u AND game_id IS NOT NULL;
  SELECT count(DISTINCT game_id)::integer INTO c_game_chats FROM public.chat_messages WHERE user_id = u AND game_id IS NOT NULL;
  SELECT COALESCE(balance, 0) INTO c_balance FROM public.farcoin_balances WHERE user_id = u;
  SELECT count(*)::integer INTO c_votes FROM public.festival_votes WHERE user_id = u;
  SELECT count(*)::integer INTO c_codes FROM public.code_redemptions WHERE user_id = u;
  SELECT count(*)::integer INTO c_friends FROM public.friendships WHERE status = 'accepted' AND (requester_id = u OR recipient_id = u);
  SELECT count(*)::integer INTO c_creator FROM public.creator_support WHERE user_id = u;
  SELECT count(*)::integer INTO c_subs FROM public.game_submissions WHERE user_id = u;
  SELECT count(*)::integer INTO c_subs_ok FROM public.game_submissions WHERE user_id = u AND status = 'approved';
  SELECT count(*)::integer INTO c_played FROM public.recently_played WHERE user_id = u;
  SELECT CASE WHEN avatar_path IS NOT NULL AND avatar_path <> '' THEN 1 ELSE 0 END,
         GREATEST(0, floor(EXTRACT(EPOCH FROM (now() - created_at)) / 86400))::integer
    INTO c_avatar, c_days
    FROM public.profiles WHERE user_id = u;

  INSERT INTO public.user_achievements(user_id, achievement_id)
  SELECT u, a.id
  FROM public.achievements a
  WHERE a.published AND (
    (a.action = 'account_created' AND a.target_count <= 1)
    OR (a.action = 'set_avatar' AND c_avatar >= a.target_count)
    OR (a.action = 'account_days' AND c_days >= a.target_count)
    OR (a.action = 'games_played' AND c_played >= a.target_count)
    OR (a.action = 'first_task' AND c_tasks >= a.target_count)
    OR (a.action = 'favorites_count' AND c_favorites >= a.target_count)
    OR (a.action = 'chat_messages' AND c_chat >= a.target_count)
    OR (a.action = 'game_chat_messages' AND c_game_chat >= a.target_count)
    OR (a.action = 'game_chats_joined' AND c_game_chats >= a.target_count)
    OR (a.action = 'farcoins_balance' AND c_balance >= a.target_count)
    OR (a.action = 'buy_farcoins' AND c_orders >= a.target_count)
    OR (a.action = 'buy_game' AND c_purchases >= a.target_count)
    OR (a.action = 'festival_challenge' AND c_challenges >= a.target_count)
    OR (a.action = 'challenge_entries' AND c_entries >= a.target_count)
    OR (a.action = 'festival_votes' AND c_votes >= a.target_count)
    OR (a.action = 'codes_redeemed' AND c_codes >= a.target_count)
    OR (a.action = 'friends_count' AND c_friends >= a.target_count)
    OR (a.action = 'support_creator' AND c_creator >= a.target_count)
    OR (a.action = 'submissions_sent' AND c_subs >= a.target_count)
    OR (a.action = 'submissions_approved' AND c_subs_ok >= a.target_count)
  )
  ON CONFLICT DO NOTHING;

  -- Second pass for meta-achievements based on total unlocked achievements
  SELECT count(*)::integer INTO c_unlocked FROM public.user_achievements WHERE user_id = u;
  INSERT INTO public.user_achievements(user_id, achievement_id)
  SELECT u, a.id
  FROM public.achievements a
  WHERE a.published AND a.action = 'achievements_unlocked' AND c_unlocked >= a.target_count
  ON CONFLICT DO NOTHING;
END $function$;