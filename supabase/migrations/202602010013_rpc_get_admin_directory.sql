-- Migration: Get Admin Directory (Profiles + Auth Email)
-- Created: 2026-02-01

CREATE OR REPLACE FUNCTION public.get_admin_directory()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  email text,
  full_name text,
  display_name text,
  company_name text,
  role text,
  points int,
  clips_per_week int,
  phone text,
  created_at timestamptz,
  account_id uuid,
  account_plan text
)
LANGUAGE plpgsql
SECURITY DEFINER -- Allows reading auth.users
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.user_id,
    au.email::text,
    p.full_name,
    p.display_name,
    p.company_name,
    p.role,
    0, -- Placeholder for points if not in profiles
    COALESCE(p.clips_per_week, 0),
    p.phone,
    p.created_at,
    p.account_id,
    a.plan as account_plan
  FROM public.profiles p
  JOIN auth.users au ON p.user_id = au.id
  LEFT JOIN public.accounts a ON p.account_id = a.id
  ORDER BY p.created_at DESC;
END;
$$;

-- Secure the function
REVOKE EXECUTE ON FUNCTION public.get_admin_directory() FROM public;
REVOKE EXECUTE ON FUNCTION public.get_admin_directory() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_admin_directory() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_directory() TO service_role;
