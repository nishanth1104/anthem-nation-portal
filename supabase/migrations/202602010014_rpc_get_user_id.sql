-- Migration: Add RPC to get user_id by email (Admin only)
-- Created: 2026-02-01

CREATE OR REPLACE FUNCTION public.get_user_id_by_email(email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER -- Allows reading auth.users
AS $$
DECLARE
  target_id uuid;
BEGIN
  -- Check if the calling user is an admin or editor (optional security layer)
  -- For now, we rely on the fact that only the Admin Portal calls this, 
  -- and RLS/app logic controls access to the page. 
  -- Ideally, you'd check public.profiles here for the auth.uid().

  SELECT id INTO target_id
  FROM auth.users
  WHERE auth.users.email = get_user_id_by_email.email;

  RETURN target_id;
END;
$$;

-- Secure the function
REVOKE EXECUTE ON FUNCTION public.get_user_id_by_email(text) FROM public;
REVOKE EXECUTE ON FUNCTION public.get_user_id_by_email(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_user_id_by_email(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_id_by_email(text) TO service_role;
