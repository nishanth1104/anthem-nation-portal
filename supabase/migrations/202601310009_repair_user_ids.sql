-- =====================================================
-- REPAIR USER_ID MAPPING
-- This converts old email-based user_ids to UUIDs
-- =====================================================

BEGIN;

-- 1. Update profiles where user_id is an email string
-- but that email exists in auth.users
UPDATE public.profiles p
SET user_id = au.id
FROM auth.users au
WHERE p.user_id = au.email
  AND p.user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

-- 2. Audit the results
SELECT 
    user_id, 
    id as profile_id, 
    account_id 
FROM public.profiles 
WHERE user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

COMMIT;
