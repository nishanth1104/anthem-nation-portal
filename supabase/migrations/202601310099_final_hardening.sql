-- FINAL PLATFORM HARDENING
-- RUN THIS ONLY AFTER THE SCHEAM CONVERSION (profiles.user_id to UUID) IS CONFIRMED SUCCESSFUL

BEGIN;

-- =====================================================
-- 1) INDEXING FOR PERFORMANCE
-- =====================================================
-- Standard B-Tree index for UUID lookups and JOINs
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_account_id ON public.projects(account_id);
CREATE INDEX IF NOT EXISTS idx_media_sources_account_id ON public.media_sources(account_id);
CREATE INDEX IF NOT EXISTS idx_media_deliverables_account_id ON public.media_deliverables(account_id);

-- =====================================================
-- 2) SECURE AUTO-PROVISIONING (Trigger)
-- =====================================================

-- This function runs with service_role permissions (SECURITY DEFINER)
-- to ensure it can create accounts/profiles regardless of RLS.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  target_account_id UUID;
  default_company_name TEXT;
BEGIN
  -- 1. Check if an account already exists for this email
  SELECT id INTO target_account_id
  FROM public.accounts
  WHERE email = NEW.email
  LIMIT 1;

  -- 2. If no account exists, create a default one
  IF target_account_id IS NULL THEN
    -- Extract username from email as default company name
    default_company_name := SPLIT_PART(NEW.email, '@', 1);
    
    INSERT INTO public.accounts (company_name, email, plan)
    VALUES (default_company_name, NEW.email, 'song')
    RETURNING id INTO target_account_id;
  END IF;

  -- 3. Create the profile linked to the (new or existing) account
  INSERT INTO public.profiles (user_id, account_id)
  VALUES (NEW.id, target_account_id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Re-attach the trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 3) SECURE SCOPED RLS POLICIES
-- =====================================================

-- Helper to get current account_id
CREATE OR REPLACE FUNCTION public.current_account_id()
RETURNS UUID AS $$
  SELECT account_id FROM public.profiles WHERE user_id = auth.uid()
$$ LANGUAGE SQL STABLE;

-- --- ACCOUNTS ---
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own account" ON public.accounts;
CREATE POLICY "Users can view their own account"
  ON public.accounts FOR SELECT
  USING (id = public.current_account_id());

DROP POLICY IF EXISTS "Users can update their own account" ON public.accounts;
CREATE POLICY "Users can update their own account"
  ON public.accounts FOR UPDATE
  USING (id = public.current_account_id());

-- --- PROFILES ---
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles_own" ON public.profiles;
CREATE POLICY "profiles_own" ON public.profiles FOR SELECT USING (user_id = auth.uid());

-- --- PROJECTS ---
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "projects_scoped" ON public.projects;
CREATE POLICY "projects_scoped" ON public.projects FOR ALL USING (account_id = public.current_account_id());

DROP POLICY IF EXISTS "projects_scoped_insert" ON public.projects;
CREATE POLICY "projects_scoped_insert"
  ON public.projects FOR INSERT
  WITH CHECK (account_id = public.current_account_id());

DROP POLICY IF EXISTS "projects_scoped_update" ON public.projects;
CREATE POLICY "projects_scoped_update"
  ON public.projects FOR UPDATE
  USING (account_id = public.current_account_id());

-- --- MEDIA ---
ALTER TABLE public.media_sources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "sources_scoped" ON public.media_sources;
CREATE POLICY "sources_scoped" ON public.media_sources FOR ALL USING (account_id = public.current_account_id());

ALTER TABLE public.media_deliverables ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "deliverables_scoped" ON public.media_deliverables;
CREATE POLICY "deliverables_scoped" ON public.media_deliverables FOR ALL USING (account_id = public.current_account_id());

-- =====================================================
-- 4) CLEANUP PERMISSIONS
-- =====================================================
-- Revoke broad permissions from public/anon
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

COMMIT;
