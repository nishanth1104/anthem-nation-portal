-- Migration: Add Phone Number to Profiles
-- Created: 2026-02-01

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS phone TEXT;

COMMENT ON COLUMN public.profiles.phone IS 'User phone number for contact/notifications';
