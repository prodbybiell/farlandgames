DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'user'::public.app_role
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = u.id)
ON CONFLICT DO NOTHING;

INSERT INTO public.profiles (user_id, username, created_at)
SELECT u.id,
  COALESCE(
    NULLIF(btrim(COALESCE(u.raw_user_meta_data->>'username', '')), ''),
    COALESCE(NULLIF(left(regexp_replace(split_part(COALESCE(u.email, 'player'), '@', 1), '[^A-Za-z0-9._-]', '', 'g'), 30), ''), 'player')
  ),
  COALESCE(u.created_at, now())
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = u.id)
ON CONFLICT (user_id) DO NOTHING;