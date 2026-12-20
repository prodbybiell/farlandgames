ALTER TABLE public.games
  ADD COLUMN folder_path text,
  ADD COLUMN folder_entry text;

ALTER TABLE public.game_submissions
  ADD COLUMN orientation text NOT NULL DEFAULT 'both',
  ADD COLUMN categories text[] NOT NULL DEFAULT '{}',
  ADD COLUMN engine text,
  ADD COLUMN developer text NOT NULL DEFAULT '',
  ADD COLUMN publisher text NOT NULL DEFAULT '',
  ADD COLUMN release_year integer,
  ADD COLUMN multiplayer boolean NOT NULL DEFAULT false,
  ADD COLUMN mobile_support boolean NOT NULL DEFAULT false,
  ADD COLUMN difficulty text NOT NULL DEFAULT '',
  ADD COLUMN game_modes text NOT NULL DEFAULT '',
  ADD COLUMN how_to_play text NOT NULL DEFAULT '',
  ADD COLUMN controls jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN pro_tips text NOT NULL DEFAULT '',
  ADD COLUMN folder_path text,
  ADD COLUMN folder_entry text;

UPDATE public.game_submissions SET categories = ARRAY[category];

CREATE OR REPLACE FUNCTION public.sync_submission_categories()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF NEW.categories IS NULL OR cardinality(NEW.categories) = 0 THEN
    NEW.categories := ARRAY[NEW.category];
  ELSE
    NEW.category := NEW.categories[1];
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER sync_submission_categories BEFORE INSERT OR UPDATE ON public.game_submissions
  FOR EACH ROW EXECUTE FUNCTION public.sync_submission_categories();

ALTER TABLE public.games
  ADD CONSTRAINT games_folder_source_check CHECK (source_type <> 'folder' OR (folder_path IS NOT NULL AND folder_entry IS NOT NULL)),
  ADD CONSTRAINT games_engine_required CHECK (engine IS NOT NULL) NOT VALID;

ALTER TABLE public.game_submissions
  DROP CONSTRAINT game_submissions_source_type_check;

ALTER TABLE public.game_submissions
  ADD CONSTRAINT game_submissions_orientation_check CHECK (orientation IN ('landscape','portrait','both')),
  ADD CONSTRAINT game_submissions_categories_count CHECK (cardinality(categories) BETWEEN 1 AND 10),
  ADD CONSTRAINT game_submissions_engine_check CHECK (engine IS NULL OR engine IN ('Unity','Godot','Construct','Phaser','Cocos','Custom','Others')),
  ADD CONSTRAINT game_submissions_engine_required CHECK (engine IS NOT NULL) NOT VALID,
  ADD CONSTRAINT game_submissions_release_year_check CHECK (release_year IS NULL OR release_year BETWEEN 1970 AND 2100),
  ADD CONSTRAINT game_submissions_controls_array CHECK (jsonb_typeof(controls) = 'array'),
  ADD CONSTRAINT game_submissions_source_type_check CHECK (source_type IN ('url','html','folder')) NOT VALID,
  ADD CONSTRAINT game_submissions_folder_source_check CHECK (source_type <> 'folder' OR (folder_path IS NOT NULL AND folder_entry IS NOT NULL));

CREATE OR REPLACE FUNCTION public.review_game_submission(_submission_id uuid, _approve boolean)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    orientation,engine,developer,publisher,release_year,multiplayer,mobile_support,difficulty,game_modes,how_to_play,controls,pro_tips,folder_path,folder_entry
   ) VALUES(
    s.title,s.description,s.category,s.categories,s.thumbnail_url,s.source_type,s.source_url,regexp_replace(lower(s.title),'[^a-z0-9]+','-','g')||'-'||left(s.id::text,8),s.user_id,s.author_name,true,
    s.orientation,s.engine,s.developer,s.publisher,s.release_year,s.multiplayer,s.mobile_support,s.difficulty,s.game_modes,s.how_to_play,s.controls,s.pro_tips,s.folder_path,s.folder_entry
   ) RETURNING id INTO gid;
  ELSE
   UPDATE public.games SET
    title=s.title,description=s.description,category=s.category,categories=s.categories,thumbnail_url=s.thumbnail_url,
    source_type=s.source_type,source_url=s.source_url,author_name=s.author_name,published=true,updated_at=now(),
    orientation=s.orientation,engine=s.engine,developer=s.developer,publisher=s.publisher,release_year=s.release_year,
    multiplayer=s.multiplayer,mobile_support=s.mobile_support,difficulty=s.difficulty,game_modes=s.game_modes,
    how_to_play=s.how_to_play,controls=s.controls,pro_tips=s.pro_tips,folder_path=s.folder_path,folder_entry=s.folder_entry
   WHERE id=gid;
  END IF;
 ELSE
  UPDATE public.games SET published=false WHERE id=gid;
 END IF;
 UPDATE public.game_submissions SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,game_id=gid WHERE id=s.id;
 RETURN gid;
END $function$;