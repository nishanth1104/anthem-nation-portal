-- IMPROVED MAGIC FIX: MAP EMAILS AND CONVERT USER_ID
-- This script uses a CTE for safe mapping and is wrapped in a transaction.

BEGIN;

-- 1) Map email strings in profiles.user_id to auth.users.id
-- This ONLY updates rows where the current user_id (email) exists in auth.users
WITH mapped AS ( 
    SELECT 
        p.id AS profile_id, 
        au.id::text AS new_user_id 
    FROM public.profiles p 
    JOIN auth.users au ON p.user_id = au.email 
    WHERE p.user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' 
) 
UPDATE public.profiles p 
SET user_id = m.new_user_id 
FROM mapped m 
WHERE p.id = m.profile_id;

-- LOGGING: Check how many were updated (Run this SELECT in your editor to verify)
-- SELECT count(*) AS successfully_mapped_count FROM public.profiles WHERE user_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

-- 2) Identify remaining non-UUID rows (Review these before proceeding to Step 3)
-- SELECT id, user_id, account_id, created_at FROM public.profiles WHERE user_id IS NOT NULL AND user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' LIMIT 100;

-- 3) Cleanup: Delete remaining invalid rows (UNCOMMENT TO RUN)
-- DELETE FROM public.profiles 
-- WHERE user_id IS NOT NULL 
-- AND user_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

-- 4) Conversion: Alter column to UUID type
-- ONLY RUN THIS if the SELECT in Step 2 returns 0 rows
-- ALTER TABLE public.profiles ALTER COLUMN user_id TYPE uuid USING user_id::uuid;

-- 5) Constraint: Recreate Foreign Key to auth.users
-- ALTER TABLE public.profiles 
-- DROP CONSTRAINT IF EXISTS profiles_user_id_fkey, 
-- ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

COMMIT;
