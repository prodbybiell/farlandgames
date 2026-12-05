DROP POLICY IF EXISTS "Admins manage backgrounds" ON public.site_backgrounds;
CREATE POLICY "Admins insert backgrounds" ON public.site_backgrounds
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins update backgrounds" ON public.site_backgrounds
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins delete backgrounds" ON public.site_backgrounds
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));