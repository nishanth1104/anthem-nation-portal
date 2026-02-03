-- Migration: Fix Role Constraint
-- Purpose: Allow 'editor' role in profiles table.

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('client', 'admin', 'editor'));
