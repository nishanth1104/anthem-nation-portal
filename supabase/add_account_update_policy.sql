-- Add RLS policy to allow users to update their own account
-- Run this in Supabase SQL Editor

-- Allow users to update their own account
CREATE POLICY "Users can update their own account"
  ON accounts FOR UPDATE
  USING (id = (
    SELECT account_id FROM profiles WHERE user_id = auth.uid() LIMIT 1
  ))
  WITH CHECK (id = (
    SELECT account_id FROM profiles WHERE user_id = auth.uid() LIMIT 1
  ));

-- Note: The auth.user_account_id() function might not exist yet
-- This policy uses a subquery to find the account_id from the profile
