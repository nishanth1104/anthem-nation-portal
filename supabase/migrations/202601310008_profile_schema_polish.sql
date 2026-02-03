-- PROFILES SCHEMA POLISH: Supporting Profile Page & UI expectations
-- Add missing columns and ensure mapping consistency

BEGIN;

-- 1. Add missing columns to public.profiles if they don't exist
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'America/New_York',
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'client',
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- 2. Performance: Add index for queries that might use these columns
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- 3. Update the handle_new_user trigger to include more info if available
-- Note: NEW.raw_user_meta_data can contain things like 'full_name' from OAuth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  target_account_id UUID;
BEGIN
  BEGIN
    -- 1. Find or create account
    SELECT id INTO target_account_id FROM public.accounts WHERE email = NEW.email LIMIT 1;
    IF target_account_id IS NULL THEN
      INSERT INTO public.accounts (company_name, email, plan)
      VALUES (COALESCE(NEW.raw_user_meta_data->>'company_name', SPLIT_PART(NEW.email, '@', 1)), NEW.email, 'song')
      RETURNING id INTO target_account_id;
    END IF;

    -- 2. Create the profile
    INSERT INTO public.profiles (
        user_id, 
        account_id, 
        full_name, 
        display_name,
        role,
        avatar_url
    )
    VALUES (
        NEW.id, 
        target_account_id, 
        NEW.raw_user_meta_data->>'full_name',
        COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name'),
        COALESCE(NEW.raw_user_meta_data->>'role', 'client'),
        NEW.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (user_id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        display_name = EXCLUDED.display_name,
        avatar_url = EXCLUDED.avatar_url,
        updated_at = NOW();

    RETURN NEW;
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.auth_logs (user_id, email, error_message)
    VALUES (NEW.id, NEW.email, SQLERRM);
    RETURN NEW;
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;
