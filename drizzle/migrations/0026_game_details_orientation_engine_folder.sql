ALTER TABLE public.games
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
  ADD COLUMN pro_tips text NOT NULL DEFAULT '';

UPDATE public.games SET categories = ARRAY[category];

CREATE OR REPLACE FUNCTION public.sync_game_categories()
RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $$
BEGIN
  IF NEW.categories IS NULL OR cardinality(NEW.categories) = 0 THEN
    NEW.categories := ARRAY[NEW.category];
  ELSIF TG_OP = 'UPDATE' AND NEW.category IS DISTINCT FROM OLD.category AND NEW.categories = OLD.categories THEN
    NEW.categories := ARRAY[NEW.category] || array_remove(NEW.categories, NEW.category);
  ELSE
    NEW.category := NEW.categories[1];
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER sync_game_categories BEFORE INSERT OR UPDATE ON public.games
  FOR EACH ROW EXECUTE FUNCTION public.sync_game_categories();

ALTER TABLE public.games
  ADD CONSTRAINT games_orientation_check CHECK (orientation IN ('landscape','portrait','both')),
  ADD CONSTRAINT games_categories_count CHECK (cardinality(categories) BETWEEN 1 AND 10),
  ADD CONSTRAINT games_engine_check CHECK (engine IS NULL OR engine IN ('Unity','Godot','Construct','Phaser','Cocos','Custom','Others')),
  ADD CONSTRAINT games_release_year_check CHECK (release_year IS NULL OR release_year BETWEEN 1970 AND 2100),
  ADD CONSTRAINT games_controls_array CHECK (jsonb_typeof(controls) = 'array');

ALTER TABLE public.games DROP CONSTRAINT games_source_type_check;
ALTER TABLE public.games ADD CONSTRAINT games_source_type_check CHECK (source_type IN ('url','html','folder'));