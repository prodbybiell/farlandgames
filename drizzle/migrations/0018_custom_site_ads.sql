CREATE TABLE public.site_ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  image_url text NOT NULL CHECK (image_url ~ '^https?://' AND char_length(image_url) <= 4096),
  image_path text,
  target_url text CHECK (target_url IS NULL OR (target_url ~ '^https?://' AND char_length(target_url) <= 2048)),
  game_id uuid REFERENCES public.games(id) ON DELETE SET NULL,
  placement text NOT NULL DEFAULT 'both' CHECK (placement IN ('home', 'game', 'both')),
  published boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (game_id IS NOT NULL OR target_url IS NOT NULL)
);
CREATE INDEX site_ads_game_idx ON public.site_ads(game_id);
CREATE INDEX site_ads_display_idx ON public.site_ads(published, placement, created_at DESC);
GRANT SELECT ON public.site_ads TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_ads TO authenticated;
GRANT ALL ON public.site_ads TO service_role;
ALTER TABLE public.site_ads ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_ads_public_read ON public.site_ads
  FOR SELECT TO anon, authenticated
  USING (
    (published AND (game_id IS NULL OR EXISTS (
      SELECT 1 FROM public.games g WHERE g.id = game_id AND g.published AND NOT g.pending_update
    )))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );
CREATE POLICY site_ads_admin_insert ON public.site_ads
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY site_ads_admin_update ON public.site_ads
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY site_ads_admin_delete ON public.site_ads
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));