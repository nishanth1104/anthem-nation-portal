-- DIAGNOSTIC QUERIES: INSPECT INVALID PROFILES
-- Run these in the Supabase SQL Editor to see the scale of the issue

-- 1. Summary of user_id formats
SELECT 
    COUNT(*) as total_rows,
    COUNT(*) FILTER (WHERE user_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') as valid_uuid_count,
    COUNT(*) FILTER (WHERE user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') as invalid_uuid_count,
    COUNT(*) FILTER (WHERE user_id IS NULL) as null_count
FROM public.profiles;

-- 2. Sample offending rows (that are not UUIDs)
SELECT id, user_id, account_id, created_at
FROM public.profiles
WHERE user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
LIMIT 20;

-- 3. Check if offending user_id (emails) exist in auth.users
-- This helps us see if we can automatically map them
SELECT 
    p.user_id as profile_email,
    au.id as auth_user_id,
    p.account_id
FROM public.profiles p
JOIN auth.users au ON p.user_id = au.email
WHERE p.user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
