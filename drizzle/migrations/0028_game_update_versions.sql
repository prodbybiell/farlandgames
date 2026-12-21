ALTER TABLE public.games ADD COLUMN update_version text NOT NULL DEFAULT '';
ALTER TABLE public.game_submissions ADD COLUMN update_version text NOT NULL DEFAULT '';
CREATE OR REPLACE FUNCTION public.review_game_submission(_submission_id uuid, _approve boolean)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE s public.game_submissions; gid uuid;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 SELECT * INTO s FROM public.game_submissions WHERE id=_submission_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Submission not found'; END IF;
 gid=s.game_id;
 IF _approve THEN
  IF gid IS NULL THEN
   INSERT INTO public.games(
    title,description,category,categories,thumbnail_url,source_type,source_url,slug,created_by,author_name,published,
    orientation,engine,developer,publisher,release_year,multiplayer,mobile_support,difficulty,game_modes,how_to_play,controls,pro_tips,folder_path,folder_entry,update_version
   ) VALUES(
    s.title,s.description,s.category,s.categories,s.thumbnail_url,s.source_type,s.source_url,regexp_replace(lower(s.title),'[^a-z0-9]+','-','g')||'-'||left(s.id::text,8),s.user_id,s.author_name,true,
    s.orientation,s.engine,s.developer,s.publisher,s.release_year,s.multiplayer,s.mobile_support,s.difficulty,s.game_modes,s.how_to_play,s.controls,s.pro_tips,s.folder_path,s.folder_entry,s.update_version
   ) RETURNING id INTO gid;
  ELSE
   UPDATE public.games SET
    title=s.title,description=s.description,category=s.category,categories=s.categories,thumbnail_url=s.thumbnail_url,
    source_type=s.source_type,source_url=s.source_url,author_name=s.author_name,published=true,updated_at=now(),
    orientation=s.orientation,engine=s.engine,developer=s.developer,publisher=s.publisher,release_year=s.release_year,
    multiplayer=s.multiplayer,mobile_support=s.mobile_support,difficulty=s.difficulty,game_modes=s.game_modes,
    how_to_play=s.how_to_play,controls=s.controls,pro_tips=s.pro_tips,folder_path=s.folder_path,folder_entry=s.folder_entry,update_version=s.update_version
   WHERE id=gid;
  END IF;
 ELSE
  UPDATE public.games SET published=false WHERE id=gid;
 END IF;
 UPDATE public.game_submissions SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,game_id=gid WHERE id=s.id;
 RETURN gid;
END $function$;