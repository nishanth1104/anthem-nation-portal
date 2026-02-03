-- OPTION A: SHOW DUPLICATES (DIAGNOSTICS)
-- Run this in the Supabase SQL Editor to see which IDs are colliding.

-- 1. Identify rows that share the same user_id
SELECT 
    user_id, 
    count(*) AS occurrence_count, 
    array_agg(id) AS profile_ids
FROM public.profiles 
GROUP BY user_id 
HAVING count(*) > 1;

-- 2. Check for "shadow duplicates" (Email in one row, matching UUID in another)
-- This query finds cases where updating an email-based user_id will cause a collision with an existing UUID-based row.
SELECT 
    p1.id as profile_with_email,
    p1.user_id as email_value,
    p2.id as profile_with_uuid,
    p2.user_id as uuid_value,
    au.id as auth_user_id
FROM public.profiles p1
JOIN auth.users au ON p1.user_id = au.email
JOIN public.profiles p2 ON au.id::text = p2.user_id
WHERE p1.user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
