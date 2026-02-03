-- MASTER SCHEMA & DATA REPAIR
-- This script fixes the Projects loading issue and Profile schema cache error.
-- Use this in the Supabase SQL Editor.

DO $$ 
BEGIN
    -- 1. Ensure accounts table exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'accounts') THEN
        CREATE TABLE accounts (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            company_name TEXT NOT NULL DEFAULT 'My Company',
            email TEXT NOT NULL DEFAULT 'admin@example.com',
            plan TEXT NOT NULL DEFAULT 'song',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    END IF;

    -- 2. Ensure profiles table has correct columns
    -- id should be primary key and should link to auth.users if possible
    -- account_id is mandatory for the app
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'account_id') THEN
        ALTER TABLE profiles ADD COLUMN account_id UUID REFERENCES accounts(id) ON DELETE CASCADE;
    END IF;

    -- 3. Ensure projects table exists and has account_id
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'projects') THEN
        CREATE TABLE projects (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            primary_format TEXT DEFAULT 'short',
            topic TEXT,
            status TEXT DEFAULT 'active',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    END IF;

    -- 4. DATA SYNC: Create accounts FIRST for every user in auth.users
    -- This ensures the foreign key constraint will be satisfied
    INSERT INTO accounts (id, company_name, email, plan)
    SELECT 
        au.id, -- Use user ID as account ID for 1:1 convenience
        COALESCE(au.raw_user_meta_data->>'full_name', 'My Company'),
        COALESCE(au.email, 'user@example.com'),
        'song'
    FROM auth.users au
    WHERE NOT EXISTS (SELECT 1 FROM accounts a WHERE a.id = au.id)
    ON CONFLICT (id) DO NOTHING;

    -- 5. CRITICAL: Delete any completely broken profiles first
    -- Remove profiles that can't be fixed (no valid user_id or account_id reference)
    -- NOTE: user_id is TEXT in the actual DB (from ONE_CLICK_SETUP), so we cast auth.users.id to TEXT
    DELETE FROM profiles
    WHERE (user_id IS NULL AND NOT EXISTS (SELECT 1 FROM auth.users WHERE auth.users.id::text = profiles.id::text))
       OR (account_id IS NULL AND NOT EXISTS (SELECT 1 FROM accounts WHERE accounts.id = profiles.id));

    -- 6. Fix any existing profiles with NULL account_id or user_id
    -- Update profiles that have NULL account_id to point to their user's account
    UPDATE profiles
    SET account_id = id
    WHERE account_id IS NULL 
      AND EXISTS (SELECT 1 FROM accounts WHERE accounts.id = profiles.id);

    -- Update profiles that have NULL user_id to point to their auth user
    -- Cast to TEXT since user_id column is TEXT type
    UPDATE profiles
    SET user_id = id::text
    WHERE user_id IS NULL 
      AND EXISTS (SELECT 1 FROM auth.users WHERE auth.users.id::text = profiles.id::text);

    -- 7. Create/Update profiles for every user in auth.users
    -- IMPORTANT: profiles table requires both user_id (TEXT) and account_id (UUID)
    -- We cast auth.users.id to TEXT to match the user_id column type
    INSERT INTO profiles (id, user_id, account_id, created_at, updated_at)
    SELECT 
        au.id,
        au.id::text, -- user_id is TEXT in the actual DB, so cast UUID to TEXT
        au.id, -- account_id links to the account we just created (1:1 mapping)
        NOW(),
        NOW()
    FROM auth.users au
    WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = au.id::text)
    ON CONFLICT (user_id) DO UPDATE SET 
        account_id = EXCLUDED.account_id,
        id = EXCLUDED.id
    WHERE profiles.account_id IS NULL;

    -- 8. SAFETY CHECK: Ensure all profiles have valid account_id references
    -- Delete any orphaned profiles that reference non-existent accounts
    DELETE FROM profiles
    WHERE account_id IS NOT NULL 
      AND NOT EXISTS (SELECT 1 FROM accounts WHERE accounts.id = profiles.account_id);

END $$;

-- 9. Re-apply Permissive RLS for easy debugging
-- (Users can see their own data, but we'll use 'true' for now to match ONE_CLICK_SETUP)
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permissive" ON accounts;
CREATE POLICY "Permissive" ON accounts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permissive" ON profiles;
CREATE POLICY "Permissive" ON profiles FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permissive" ON projects;
CREATE POLICY "Permissive" ON projects FOR ALL USING (true) WITH CHECK (true);

-- 10. Grant everything to avoid 401/406 issues
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;
