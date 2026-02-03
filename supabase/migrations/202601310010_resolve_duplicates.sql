-- RESOLVE DUPLICATES (OPTION C: CONSERVATIVE CLEANUP)
-- Run this in your Supabase SQL Editor BEFORE you attempt the UUID conversion.

BEGIN;

-- 1. Identify and remove "Shadow Duplicates"
-- Cases where we have an email-based profile (e.g. info@...) 
-- AND a UUID-based profile for the SAME USER.
-- We keep the UUID-based one (p2) and delete the email-based one (p1).
DELETE FROM public.profiles p1
USING auth.users au, public.profiles p2
WHERE p1.user_id = au.email
  AND au.id::text = p2.user_id
  AND p1.user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

-- 2. General Deduplication: Keep only the oldest row for any given user_id
-- (Handles cases where accidental duplicates were created)
DELETE FROM public.profiles p1
USING public.profiles p2
WHERE p1.user_id = p2.user_id
  AND p1.created_at > p2.created_at;

-- 3. Review remaining state
SELECT user_id, count(*) FROM public.profiles GROUP BY user_id HAVING count(*) > 1;

COMMIT;
