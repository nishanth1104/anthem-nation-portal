-- Migration: Fix Profiles RLS for Admins/Editors
-- Created: 2026-02-01
-- Purpose: Allow admins and editors to view all profiles for assignment purposes.

-- 1. Helper function to safely get current user's role without RLS recursion
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM public.profiles WHERE user_id = auth.uid();
$$;

-- 2. Add Policy for Admins and Editors to View All Profiles
-- Note: 'profiles' already has RLS enabled.
-- Existing policy "profiles_own_row" covers self-view.

DROP POLICY IF EXISTS "Admins and Editors can view all profiles" ON public.profiles;

CREATE POLICY "Admins and Editors can view all profiles"
ON public.profiles
FOR SELECT
USING (
  (SELECT public.get_my_role()) IN ('admin', 'editor')
);

-- 3. Grant usage if needed (public usually has usage)
