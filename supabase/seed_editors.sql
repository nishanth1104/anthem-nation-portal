-- Seed Script: Add Test Editors
-- Run this after migrations to create test editor accounts
-- NOTE: These are for development only

-- First, let's check what profiles exist and their roles
-- SELECT id, user_id, full_name, email, role FROM profiles;

-- To promote an existing profile to editor role:
-- UPDATE profiles SET role = 'editor' WHERE email = 'editor@example.com';

-- To promote an existing profile to admin role:
-- UPDATE profiles SET role = 'admin' WHERE email = 'admin@example.com';

-- Example: Create editor profiles for existing auth users
-- (Run after users have signed up via the app)

-- Promote all existing profiles to at least have a display name if null
UPDATE profiles 
SET display_name = COALESCE(display_name, full_name, split_part(email, '@', 1))
WHERE display_name IS NULL;

-- OPTIONAL: Promote specific users to editor role
-- Uncomment and modify the email addresses as needed:

/*
UPDATE profiles 
SET role = 'editor' 
WHERE email IN (
    'editor1@example.com',
    'editor2@example.com'
);

UPDATE profiles 
SET role = 'admin' 
WHERE email IN (
    'admin@example.com'
);
*/

-- Show current editors list
SELECT 
    id,
    user_id,
    full_name,
    display_name,
    email,
    role,
    created_at
FROM profiles
WHERE role IN ('editor', 'admin')
ORDER BY role, full_name;
