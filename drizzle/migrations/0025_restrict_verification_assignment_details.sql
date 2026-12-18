DROP POLICY "verifications_public_read" ON public.user_verifications;
CREATE POLICY "verifications_scoped_read" ON public.user_verifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
