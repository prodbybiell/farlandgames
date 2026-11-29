ALTER TABLE public.games ADD COLUMN show_play_button boolean NOT NULL DEFAULT true;
ALTER TABLE public.games ADD COLUMN preview_video_url text;
ALTER TABLE public.chat_messages ADD COLUMN edited_at timestamptz;
CREATE TABLE public.site_texts (
 text_key text NOT NULL,
 lang text NOT NULL CHECK(lang IN ('en','pt','es','fr','de','it','ja','ru')),
 content text NOT NULL CHECK(char_length(content) BETWEEN 1 AND 2000),
 PRIMARY KEY(text_key,lang)
);
GRANT SELECT ON public.site_texts TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.site_texts TO authenticated;
GRANT ALL ON public.site_texts TO service_role;
ALTER TABLE public.site_texts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads site texts" ON public.site_texts FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY "Admins insert site texts" ON public.site_texts FOR INSERT TO authenticated WITH CHECK((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE POLICY "Admins update site texts" ON public.site_texts FOR UPDATE TO authenticated USING((SELECT public.has_role((SELECT auth.uid()),'admin'))) WITH CHECK((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE POLICY "Admins delete site texts" ON public.site_texts FOR DELETE TO authenticated USING((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE FUNCTION public.admin_edit_chat_message(_message_id uuid,_body text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE _msg public.chat_messages; _clean text:=btrim(coalesce(_body,''));
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF char_length(_clean) NOT BETWEEN 1 AND 500 THEN RAISE EXCEPTION 'Message must contain 1 to 500 characters'; END IF;
 SELECT * INTO _msg FROM public.chat_messages WHERE id=_message_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message not found'; END IF;
 UPDATE public.chat_messages SET body=_clean,edited_at=now() WHERE id=_message_id;
 INSERT INTO public.moderation_logs(actor_id,action,target_user_id,details) VALUES(auth.uid(),'edit_chat_message',_msg.user_id,jsonb_build_object('message_id',_msg.id,'game_id',_msg.game_id,'before',_msg.body,'after',_clean));
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_edit_chat_message(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_edit_chat_message(uuid,text) TO authenticated,service_role;
CREATE FUNCTION public.guard_game_preview_url() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF NEW.preview_video_url IS NOT NULL AND (char_length(NEW.preview_video_url)>2000 OR NEW.preview_video_url !~ '^https://') THEN RAISE EXCEPTION 'Preview video must use HTTPS'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_game_preview_url BEFORE INSERT OR UPDATE OF preview_video_url ON public.games FOR EACH ROW EXECUTE FUNCTION public.guard_game_preview_url();