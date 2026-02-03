-- 0) SAFETY: KILL ANON WRITE ACCESS & ENABLE RLS
-- Run this in the Supabase SQL Editor

-- Revoke all table writes from anon
REVOKE INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public FROM anon;

-- Ensure RLS is enabled on every core table
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_line_items ENABLE ROW LEVEL SECURITY;

-- 3) SCHEMA FIX: PROFILES.USER_ID TYPE CONFLICT
-- Standardize on UUID for auth user linkage

-- First, ensure the column is UUID. 
-- If it's already UUID, this will just confirm. If it's TEXT, it will cast.
DO $$ 
BEGIN 
    -- Only alter if it's currently text
    IF (SELECT data_type FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'user_id') = 'character varying' OR
       (SELECT data_type FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'user_id') = 'text' THEN
        
        ALTER TABLE public.profiles
          ALTER COLUMN user_id TYPE uuid
          USING user_id::uuid;
    END IF;
END $$;

-- Enforce relationship to auth.users
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_user_id_fkey,
  ADD CONSTRAINT profiles_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 4) TIGHTEN RLS: ACCOUNT-SCOPED ACCESS
-- Create helper for account scoping
CREATE OR REPLACE FUNCTION public.current_account_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT account_id
  FROM public.profiles
  WHERE user_id = auth.uid()
$$;

-- PROFILES POLICIES
DROP POLICY IF EXISTS "Permissive" ON public.profiles;
DROP POLICY IF EXISTS "profiles_all" ON public.profiles;

CREATE POLICY "profiles_own_row"
ON public.profiles
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "profiles_update_own_row"
ON public.profiles
FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- PROJECTS POLICIES (Account Scoped)
DROP POLICY IF EXISTS "Permissive" ON public.projects;
DROP POLICY IF EXISTS "projects_all" ON public.projects;

CREATE POLICY "projects_account_select"
ON public.projects
FOR SELECT
USING (account_id = public.current_account_id());

CREATE POLICY "projects_account_insert"
ON public.projects
FOR INSERT
WITH CHECK (account_id = public.current_account_id());

CREATE POLICY "projects_account_update"
ON public.projects
FOR UPDATE
USING (account_id = public.current_account_id())
WITH CHECK (account_id = public.current_account_id());

CREATE POLICY "projects_account_delete"
ON public.projects
FOR DELETE
USING (account_id = public.current_account_id());

-- MEDIA SOURCES POLICIES
DROP POLICY IF EXISTS "Enable all access for media_sources" ON public.media_sources;

CREATE POLICY "sources_account_select"
ON public.media_sources
FOR SELECT
USING (account_id = public.current_account_id());

CREATE POLICY "sources_account_insert"
ON public.media_sources
FOR INSERT
WITH CHECK (account_id = public.current_account_id());

-- MEDIA DELIVERABLES POLICIES
DROP POLICY IF EXISTS "Enable all access for media_deliverables" ON public.media_deliverables;

CREATE POLICY "deliverables_account_select"
ON public.media_deliverables
FOR SELECT
USING (account_id = public.current_account_id());

-- ACCOUNTS POLICIES
DROP POLICY IF EXISTS "Permissive" ON public.accounts;
CREATE POLICY "accounts_own_view"
ON public.accounts
FOR SELECT
USING (id = public.current_account_id());
