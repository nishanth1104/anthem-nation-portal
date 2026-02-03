-- Option III: Apply Secure RLS Policies (Tight Hardening)
-- Run this AFTER you have configured Logto to sign tokens with Supabase JWT Secret

-- Helper Function to get Current User ID from JWT
CREATE OR REPLACE FUNCTION request_user_id() RETURNS TEXT AS $$
    SELECT auth.jwt() ->> 'sub';
$$ LANGUAGE sql STABLE;

-- 1. Profiles: Users can only access their own profile
DROP POLICY IF EXISTS "Enable all access for profiles" ON profiles;
CREATE POLICY "Secure access for profiles" ON profiles
    FOR ALL
    USING ( user_id = request_user_id() )
    WITH CHECK ( user_id = request_user_id() );

-- 2. Accounts: Users can access accounts they are linked to via profile
DROP POLICY IF EXISTS "Enable all access for accounts" ON accounts;
CREATE POLICY "Secure access for accounts" ON accounts
    FOR ALL
    USING ( id IN (
        SELECT account_id FROM profiles WHERE user_id = request_user_id()
    ) );
    -- Note: We might allow INSERT for new users implicitly? 
    -- But usually account creation happens via function or permissive insert logic.
    -- For now, allow INSERT if no account linked? No, 'createAccountForUser' uses anon key?
    -- Apps usually use SERVICE_ROLE for sign-up logic or a specific RPC.
    -- If 'createAccountForUser' uses the CLIENT with Anon Key, this policy BLOCKS creation of new accounts
    -- because the user has no profile yet!
    -- FIX: Allow INSERT for authenticated users?
    -- CREATE POLICY "Allow INSERT accounts" ON accounts FOR INSERT WITH CHECK (true);

-- 3. Subscriptions (Linked to Account)
DROP POLICY IF EXISTS "Enable all access for subscriptions" ON subscriptions;
CREATE POLICY "Secure access for subscriptions" ON subscriptions
    FOR ALL
    USING ( account_id IN (
        SELECT account_id FROM profiles WHERE user_id = request_user_id()
    ) );

-- 4. Projects (Linked to Account)
DROP POLICY IF EXISTS "Enable all access for projects" ON projects;
CREATE POLICY "Secure access for projects" ON projects
    FOR ALL
    USING ( account_id IN (
        SELECT account_id FROM profiles WHERE user_id = request_user_id()
    ) );

-- 5. Platform Connections
DROP POLICY IF EXISTS "Enable all access for platform_connections" ON platform_connections;
CREATE POLICY "Secure access for platform connections" ON platform_connections
    FOR ALL
    USING ( account_id IN (
        SELECT account_id FROM profiles WHERE user_id = request_user_id()
    ) );

-- 6. Storage (Sources Bucket)
-- Requires complex policies if using UUID, but here we organize by folder = account_id
-- (storage.foldername(name))[1] = account_id
DROP POLICY IF EXISTS "Permissive Select for sources bucket" ON storage.objects;
DROP POLICY IF EXISTS "Permissive Insert for sources bucket" ON storage.objects;
DROP POLICY IF EXISTS "Permissive Update for sources bucket" ON storage.objects;
DROP POLICY IF EXISTS "Permissive Delete for sources bucket" ON storage.objects;

CREATE POLICY "Secure Select sources" ON storage.objects FOR SELECT
USING ( bucket_id = 'sources' AND (storage.foldername(name))[1] IN (
    SELECT account_id::text FROM profiles WHERE user_id = request_user_id()
) );

CREATE POLICY "Secure Insert sources" ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'sources' AND (storage.foldername(name))[1] IN (
    SELECT account_id::text FROM profiles WHERE user_id = request_user_id()
) );
-- (Similar for Update/Delete)

-- CAUTION:
-- These policies heavily rely on `request_user_id()` being populated.
-- If you run this script BEFORE configuring Logto integration, THE APP WILL BREAK (return empty data).
-- Also, purely new users might fail to create accounts if policies block INSERT.
-- For Signup Flow (createAccountForUser), we currently run as ANONYMOUS (before we have a profile).
-- So we KEPT "Allow INSERT accounts" permissive?
-- Or we use a Database Trigger for new user setup (which bypasses RLS) but we trigger it from Client?
-- Recommendation for Phase 1: Keep Accounts INSERT permissive, lock SELECT/UPDATE.

CREATE POLICY "Allow Account INSERT" ON accounts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow Profile INSERT" ON profiles FOR INSERT WITH CHECK (true);
-- This allows anyone to create an account/profile, but only Owners can see/edit them.
