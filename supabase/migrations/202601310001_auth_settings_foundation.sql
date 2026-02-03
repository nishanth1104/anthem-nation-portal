-- =====================================================
-- AUTH + SETTINGS FOUNDATION
-- Run this AFTER profile_schema_polish and lockdown
-- =====================================================

BEGIN;

-- 1. Verify profiles schema (should already exist from previous migrations)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'user_id' 
    AND data_type = 'uuid'
  ) THEN
    RAISE EXCEPTION 'profiles.user_id must be UUID type. Run profile_schema_polish first.';
  END IF;
END $$;

-- 2. Add user preferences/settings columns if not exists
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS email_notifications BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS marketing_emails BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS weekly_digest BOOLEAN DEFAULT true;

-- 3. Ensure indexes exist
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_account_id ON public.profiles(account_id);

-- 4. RLS Helper (should exist from lockdown, recreate to be safe)
CREATE OR REPLACE FUNCTION public.current_account_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT account_id FROM public.profiles WHERE user_id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 5. Ensure RLS is enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

-- 6. Drop old permissive policies if they exist
DROP POLICY IF EXISTS "Enable read access for all users" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.profiles;
DROP POLICY IF EXISTS "profiles_own" ON public.profiles;

-- 7. Create strict RLS policies for profiles
CREATE POLICY "profiles_select_own" 
  ON public.profiles FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "profiles_update_own" 
  ON public.profiles FOR UPDATE 
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Profiles are created by trigger only, no manual insert
-- If you need manual creation for testing, add:
-- CREATE POLICY "profiles_insert_own" 
--   ON public.profiles FOR INSERT 
--   WITH CHECK (user_id = auth.uid());

-- 8. Accounts RLS (users can view their account)
DROP POLICY IF EXISTS "accounts_view" ON public.accounts;
DROP POLICY IF EXISTS "accounts_select_own" ON public.accounts;
DROP POLICY IF EXISTS "accounts_update_own" ON public.accounts;

CREATE POLICY "accounts_select_own" 
  ON public.accounts FOR SELECT 
  USING (id = public.current_account_id());

CREATE POLICY "accounts_update_own" 
  ON public.accounts FOR UPDATE 
  USING (id = public.current_account_id())
  WITH CHECK (id = public.current_account_id());

-- 9. Final permission lockdown (should be done in lockdown.sql, but verify)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- 10. Revoke execute on helper from public
REVOKE EXECUTE ON FUNCTION public.current_account_id() FROM PUBLIC, anon, authenticated;

COMMIT;
