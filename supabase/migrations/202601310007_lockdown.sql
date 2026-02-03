-- FINAL SECURITY LOCKDOWN: ALL MEASURES
-- This script applies the most restrictive security posture.

BEGIN;

-- =====================================================
-- 1) REINFORCE ANON LOCKDOWN
-- =====================================================
-- Ensure anon can't touch any data in public
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;

-- =====================================================
-- 2) SECURE RLS HELPERS (SECURITY DEFINER)
-- =====================================================
-- Making current_account_id SECURITY DEFINER ensures it always works
-- even if RLS on the profiles table is restricted.
CREATE OR REPLACE FUNCTION public.current_account_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT account_id FROM public.profiles WHERE user_id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Ensure users can't call these functions directly via API (RPC)
REVOKE EXECUTE ON FUNCTION public.current_account_id() FROM PUBLIC, anon, authenticated;
-- Note: It will still work internally within RLS policies.

-- =====================================================
-- 3) AUTH LOGS ENHANCEMENTS
-- =====================================================
-- Only service_role can read logs. Authenticated users cannot see them.
ALTER TABLE public.auth_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_only_logs" ON public.auth_logs;
CREATE POLICY "service_role_only_logs" ON public.auth_logs 
  FOR ALL TO service_role USING (true);

-- =====================================================
-- 4) STRENGTHENED INSERT POLICIES (No forged account_id)
-- =====================================================

-- PROJECTS
DROP POLICY IF EXISTS "projects_insert" ON public.projects;
CREATE POLICY "projects_insert" ON public.projects 
  FOR INSERT WITH CHECK (
    account_id = public.current_account_id() 
    AND account_id IS NOT NULL -- Prevents inserting if profile doesn't exist
  );

-- MEDIA SOURCES
DROP POLICY IF EXISTS "sources_insert" ON public.media_sources;
CREATE POLICY "sources_insert" ON public.media_sources 
  FOR INSERT WITH CHECK (
    account_id = public.current_account_id()
    AND account_id IS NOT NULL
  );

-- MEDIA DELIVERABLES
DROP POLICY IF EXISTS "deliverables_insert" ON public.media_deliverables;
CREATE POLICY "deliverables_insert" ON public.media_deliverables 
  FOR INSERT WITH CHECK (
    account_id = public.current_account_id()
    AND account_id IS NOT NULL
  );

-- =====================================================
-- 5) FINAL PERMISSION GRANT
-- =====================================================
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
-- We allow authenticated users only specifically permitted actions via RLS policies.

COMMIT;
