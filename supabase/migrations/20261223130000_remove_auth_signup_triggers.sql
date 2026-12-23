DO $$
DECLARE
  auth_trigger record;
BEGIN
  FOR auth_trigger IN
    SELECT tgname
    FROM pg_trigger
    WHERE tgrelid = 'auth.users'::regclass
      AND NOT tgisinternal
  LOOP
    EXECUTE format('DROP TRIGGER %I ON auth.users', auth_trigger.tgname);
  END LOOP;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND policyname = 'profiles_authenticated_insert_own'
  ) THEN
    EXECUTE '
      CREATE POLICY profiles_authenticated_insert_own
      ON public.profiles
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = id)
    ';
  END IF;
END;
$$;
