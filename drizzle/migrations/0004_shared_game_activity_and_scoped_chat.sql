CREATE TABLE public.game_activity (
 game_id uuid PRIMARY KEY REFERENCES public.games(id) ON DELETE CASCADE,
 started_at timestamptz NOT NULL DEFAULT now(),
 playing_base bigint NOT NULL DEFAULT 500 CHECK (playing_base >= 0),
 visits_base bigint NOT NULL DEFAULT 1000 CHECK (visits_base >= 0),
 likes_base bigint NOT NULL DEFAULT 100 CHECK (likes_base >= 0),
 dislikes_base bigint NOT NULL DEFAULT 10 CHECK (dislikes_base >= 0)
);
GRANT SELECT ON public.game_activity TO anon, authenticated;
GRANT ALL ON public.game_activity TO service_role;
ALTER TABLE public.game_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published activity" ON public.game_activity FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.games g WHERE g.id=game_id AND g.published AND NOT g.pending_update));
INSERT INTO public.game_activity(game_id,playing_base,visits_base,likes_base,dislikes_base)
SELECT id, greatest(player_count,500+abs(hashtextextended(id::text,0)%500)), greatest(plays,1500+abs(hashtextextended(id::text,1)%1000)), 100+abs(hashtextextended(id::text,2)%900), 10+abs(hashtextextended(id::text,3)%60) FROM public.games;
CREATE FUNCTION public.seed_game_activity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN INSERT INTO public.game_activity(game_id) VALUES(NEW.id) ON CONFLICT DO NOTHING; RETURN NEW; END $$;
CREATE TRIGGER seed_game_activity AFTER INSERT ON public.games FOR EACH ROW EXECUTE FUNCTION public.seed_game_activity();
CREATE FUNCTION public.guard_game_activity() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN IF NEW.started_at IS DISTINCT FROM OLD.started_at OR NEW.game_id IS DISTINCT FROM OLD.game_id OR NEW.playing_base<OLD.playing_base OR NEW.visits_base<OLD.visits_base OR NEW.likes_base<OLD.likes_base OR NEW.dislikes_base<OLD.dislikes_base THEN RAISE EXCEPTION 'Activity cannot decrease or restart'; END IF; RETURN NEW; END $$;
CREATE TRIGGER guard_game_activity BEFORE UPDATE ON public.game_activity FOR EACH ROW EXECUTE FUNCTION public.guard_game_activity();
CREATE FUNCTION public.get_game_activity() RETURNS TABLE(game_id uuid,playing bigint,visits bigint,likes bigint,dislikes bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT a.game_id,a.playing_base+floor(t.seconds/5)::bigint,a.visits_base+floor(t.seconds/5)::bigint*3,a.likes_base+floor(t.seconds/60)::bigint,a.dislikes_base+floor(t.seconds/180)::bigint
 FROM public.game_activity a JOIN public.games g ON g.id=a.game_id CROSS JOIN LATERAL (SELECT greatest(0,extract(epoch FROM now()-a.started_at)) AS seconds) t
 WHERE g.published AND NOT g.pending_update AND (auth.uid() IS NULL OR NOT public.is_user_banned(auth.uid()));
$$;
REVOKE EXECUTE ON FUNCTION public.get_game_activity() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_game_activity() TO anon,authenticated,service_role;
REVOKE EXECUTE ON FUNCTION public.seed_game_activity() FROM PUBLIC,anon,authenticated;
ALTER TABLE public.chat_messages ADD COLUMN game_id uuid REFERENCES public.games(id) ON DELETE CASCADE;
CREATE INDEX chat_messages_game_created_idx ON public.chat_messages(game_id,created_at DESC);
CREATE FUNCTION public.guard_game_chat_scope() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.game_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.games WHERE id=NEW.game_id AND published AND NOT pending_update) THEN RAISE EXCEPTION 'Game chat unavailable'; END IF;
 NEW.body:=btrim(NEW.body);
 IF char_length(NEW.body) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Message must contain 1 to 500 characters'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_game_chat_scope BEFORE INSERT ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION public.guard_game_chat_scope();
DROP POLICY "Members read chat" ON public.chat_messages;
CREATE POLICY "Members read chat" ON public.chat_messages FOR SELECT TO authenticated USING (NOT (SELECT public.is_user_banned((SELECT auth.uid()))) AND (game_id IS NULL OR EXISTS(SELECT 1 FROM public.games WHERE id=game_id AND published AND NOT pending_update)));
