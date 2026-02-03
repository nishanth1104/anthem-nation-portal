# Supabase Setup Guide for Anthem Nation Portal

This guide walks you through setting up the Supabase database for the Anthem Nation portal.

## Prerequisites

- Supabase account with project created
- Access to Supabase SQL Editor
- Environment variables configured in `.env.local`

## Step 1: Run Database Schema

1. Open your Supabase project dashboard
2. Navigate to **SQL Editor** in the left sidebar
3. Click **New Query**
4. Copy the entire contents of `supabase/schema.sql`
5. Paste into the SQL Editor
6. Click **Run** to execute

This will create:
- All tables (`accounts`, `profiles`, `projects`, `media_sources`, `media_deliverables`, `invoices`, `usage_ledger`, etc.)
- Indexes for performance
- RLS policies for multi-tenant security
- Helper functions for auth
- Triggers for `updated_at` timestamps

## Step 2: Run Seed Data (Optional)

For development/testing:

1. In the SQL Editor, click **New Query**
2. Copy the entire contents of `supabase/seed.sql`
3. Paste and **Run**

This creates:
- Demo account (`demo@anthemnation.com`)
- Active subscription (Tune plan)
- Sample invoice with line items
- Usage ledger entries

## Step 3: Create Storage Buckets

1. Navigate to **Storage** in the left sidebar
2. Click **New Bucket**
3. Create bucket named `sources`:
   - Public: **No** (private)
   - File size limit: 500 MB
   - Allowed MIME types: `video/*`, `audio/*`, `image/*`
4. Repeat for bucket named `deliverables`

### Storage Policies

For each bucket, add these policies:

**Policy 1: Upload to own folder**
```sql
CREATE POLICY "Users can upload to their folder"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'sources' AND
  auth.uid() IN (
    SELECT user_id FROM profiles 
    WHERE account_id = (storage.foldername(name))[1]::uuid
  )
);
```

**Policy 2: Read own files**
```sql
CREATE POLICY "Users can read their files"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'sources' AND
  auth.uid() IN (
    SELECT user_id FROM profiles 
    WHERE account_id = (storage.foldername(name))[1]::uuid
  )
);
```

Repeat for `deliverables` bucket (change `bucket_id` to `'deliverables'`).

## Step 4: Create Test User Profile

After running the schema and seed data:

1. Sign in to the portal using magic link (http://localhost:8080/login)
2. Enter your email and click "Send Magic Link"
3. Check your email and click the link
4. **Important**: After first sign-in, manually create your profile:

```sql
-- In Supabase SQL Editor
INSERT INTO profiles (user_id, account_id)
VALUES (
  '<your_user_id>',  -- Get this from auth.users table
  '00000000-0000-0000-0000-000000000001'  -- Demo account ID
);
```

To find your `user_id`:
```sql
SELECT id, email FROM auth.users ORDER BY created_at DESC LIMIT 1;
```

## Step 5: Verify Setup

Test the integration:

1. Sign in to the portal
2. Navigate to `/dashboard`
3. Try creating a project (should save to Supabase)
4. Check Supabase Table Editor to see the new project row

## Troubleshooting

### "Missing Supabase environment variables"
- Ensure `.env.local` exists with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Restart the dev server after adding env vars

### "Error loading profile"
- Check that you created a profile row in the `profiles` table
- Verify the `user_id` matches your auth user

### "Permission denied" errors
- RLS policies are active
- Ensure you're signed in
- Check that your profile has the correct `account_id`

### Storage upload fails
- Verify storage buckets exist
- Check storage policies are created
- Ensure file path format is `{account_id}/{project_id}/{filename}`

## Next Steps

Once the database is set up:

1. Update frontend components to use Supabase stores
2. Test project creation end-to-end
3. Implement media upload with Storage
4. Add backend routes for Helcim integration

## Auto-Create Profile Trigger (Optional)

To automatically create profiles on first sign-in:

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create a new account for the user
  INSERT INTO public.accounts (company_name, email, plan)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'company_name', 'New Account'),
    NEW.email,
    'song'  -- Default plan
  )
  RETURNING id INTO NEW.raw_user_meta_data->>'account_id';
  
  -- Create profile linking user to account
  INSERT INTO public.profiles (user_id, account_id)
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data->>'account_id')::uuid
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

This will automatically create an account and profile for every new user.
