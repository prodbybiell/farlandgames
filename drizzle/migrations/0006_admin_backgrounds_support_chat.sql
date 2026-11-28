ALTER TABLE public.site_backgrounds ADD COLUMN admin_only boolean NOT NULL DEFAULT false;
ALTER POLICY "Read published backgrounds" ON public.site_backgrounds USING ((published AND NOT admin_only) OR public.has_role(auth.uid(), 'admin'));
ALTER POLICY "Read published background images" ON storage.objects USING (bucket_id = 'site-backgrounds' AND (public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.site_backgrounds b WHERE b.image_path = storage.objects.name AND b.published AND NOT b.admin_only)));
CREATE TABLE public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_user_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  from_admin boolean NOT NULL DEFAULT false,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_messages_thread_idx ON public.support_messages (thread_user_id, created_at);
GRANT SELECT, INSERT ON public.support_messages TO authenticated;
GRANT ALL ON public.support_messages TO service_role;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own support thread" ON public.support_messages FOR SELECT TO authenticated USING (thread_user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Send support messages" ON public.support_messages FOR INSERT TO authenticated WITH CHECK (sender_id = (select auth.uid()) AND ((thread_user_id = (select auth.uid()) AND NOT from_admin) OR (from_admin AND (select public.has_role((select auth.uid()), 'admin')))));
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;