-- Auto-create profile trigger for Logto users
-- This trigger will automatically create a profile when a user signs in
-- and match them to an account based on their email

-- First, create the function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  matching_account_id UUID;
BEGIN
  -- Find account with matching email
  SELECT id INTO matching_account_id
  FROM public.accounts
  WHERE email = NEW.email
  LIMIT 1;

  -- If account exists, create profile
  IF matching_account_id IS NOT NULL THEN
    INSERT INTO public.profiles (user_id, account_id, created_at, updated_at)
    VALUES (NEW.id, matching_account_id, NOW(), NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
