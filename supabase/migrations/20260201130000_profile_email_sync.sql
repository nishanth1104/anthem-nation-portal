-- Add email to profiles for Helcim webhook lookup
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;

-- Sync existing emails
UPDATE public.profiles p 
SET email = u.email 
FROM auth.users u 
WHERE p.user_id = u.id;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
