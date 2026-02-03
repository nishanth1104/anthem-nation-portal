-- SECURITY POLISH: TIGHTEN RLS & FUNCTION PERMISSIONS
-- This script further restricts the platform for maximum safety.

BEGIN;

-- =====================================================
-- 1) REVOKE EXECUTE ON SECURITY DEFINER FUNCTIONS
-- =====================================================
-- We don't want users calling these manually from the API
REVOKE EXECUTE ON FUNCTION public.handle_new_user FROM PUBLIC, anon, authenticated;
-- Note: current_account_id MUST remain executable by authenticated users for RLS to work.

-- =====================================================
-- 2) TIGHTEN RLS (Move from 'FOR ALL' to specific actions)
-- =====================================================

-- --- ACCOUNTS (Allow update company name) ---
DROP POLICY IF EXISTS "accounts_update" ON public.accounts;
CREATE POLICY "accounts_update" ON public.accounts 
  FOR UPDATE USING (id = public.current_account_id());

-- --- PROJECTS (Specific checks for Insert/Update) ---
DROP POLICY IF EXISTS "projects_scoped" ON public.projects;

CREATE POLICY "projects_select" ON public.projects 
  FOR SELECT USING (account_id = public.current_account_id());

CREATE POLICY "projects_insert" ON public.projects 
  FOR INSERT WITH CHECK (account_id = public.current_account_id());

CREATE POLICY "projects_update" ON public.projects 
  FOR UPDATE USING (account_id = public.current_account_id());

CREATE POLICY "projects_delete" ON public.projects 
  FOR DELETE USING (account_id = public.current_account_id());

-- --- MEDIA SOURCES ---
DROP POLICY IF EXISTS "sources_scoped" ON public.media_sources;

CREATE POLICY "sources_select" ON public.media_sources 
  FOR SELECT USING (account_id = public.current_account_id());

CREATE POLICY "sources_insert" ON public.media_sources 
  FOR INSERT WITH CHECK (account_id = public.current_account_id());

CREATE POLICY "sources_delete" ON public.media_sources 
  FOR DELETE USING (account_id = public.current_account_id());

-- --- MEDIA DELIVERABLES ---
DROP POLICY IF EXISTS "deliverables_scoped" ON public.media_deliverables;

CREATE POLICY "deliverables_select" ON public.media_deliverables 
  FOR SELECT USING (account_id = public.current_account_id());

CREATE POLICY "deliverables_insert" ON public.media_deliverables 
  FOR INSERT WITH CHECK (account_id = public.current_account_id());

CREATE POLICY "deliverables_update" ON public.media_deliverables 
  FOR UPDATE USING (account_id = public.current_account_id());

-- =====================================================
-- 3) TRIGGER ERROR LOGGING (Optional but Recommended)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.auth_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID,
    email TEXT,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.auth_logs ENABLE ROW LEVEL SECURITY; -- Hidden table

-- Update handle_new_user to log errors
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  target_account_id UUID;
BEGIN
  BEGIN
    SELECT id INTO target_account_id FROM public.accounts WHERE email = NEW.email LIMIT 1;
    IF target_account_id IS NULL THEN
      INSERT INTO public.accounts (company_name, email, plan)
      VALUES (SPLIT_PART(NEW.email, '@', 1), NEW.email, 'song')
      RETURNING id INTO target_account_id;
    END IF;

    INSERT INTO public.profiles (user_id, account_id)
    VALUES (NEW.id, target_account_id)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.auth_logs (user_id, email, error_message)
    VALUES (NEW.id, NEW.email, SQLERRM);
    RETURN NEW; -- Don't block sign-in even if profile creation fails
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;
