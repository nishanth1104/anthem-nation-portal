-- Migration: Repair Profiles Schema
-- Created: 2026-02-01
-- Purpose: Ensure all columns required by the application exist in public.profiles.

BEGIN;

-- 1. Essential Columns
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'client',
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'America/New_York';

-- 2. Configuration & Bandwidth Columns (The source of the error)
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS clips_per_week INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS email_notifications BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS marketing_emails BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS weekly_digest BOOLEAN DEFAULT true;

-- 3. Ensure account_id exists and is foreign key
-- We add the column first if missing
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS account_id UUID;

-- Then we safely add the constraint only if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_account_id_fkey') THEN
    ALTER TABLE public.profiles 
    ADD CONSTRAINT profiles_account_id_fkey 
    FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 4. Comments
COMMENT ON COLUMN public.profiles.clips_per_week IS 'Configured editor bandwidth / capacity in clips per week';
COMMENT ON COLUMN public.profiles.role IS 'User role: client, editor, or admin';

COMMIT;

-- Force schema cache reload (PostgREST)
NOTIFY pgrst, 'reload config';
