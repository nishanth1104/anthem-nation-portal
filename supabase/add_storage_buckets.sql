-- Create Storage Bucket for 'sources'
-- Run this in Supabase SQL Editor

-- 1. Create the bucket (insert into storage.buckets)
INSERT INTO storage.buckets (id, name, public)
VALUES ('sources', 'sources', false)
ON CONFLICT (id) DO NOTHING;

-- 2. Enable RLS on objects (it's enabled by default on storage.objects but we need policies)
-- Note: 'storage' schema RLS is tricky. We need policies on storage.objects.

-- 3. Create RLS Policies for 'sources' (Permissive for Anonymous Access)
-- Allow Select
CREATE POLICY "Permissive Select for sources bucket"
ON storage.objects FOR SELECT
USING ( bucket_id = 'sources' );

-- Allow Insert
CREATE POLICY "Permissive Insert for sources bucket"
ON storage.objects FOR INSERT
WITH CHECK ( bucket_id = 'sources' );

-- Allow Update
CREATE POLICY "Permissive Update for sources bucket"
ON storage.objects FOR UPDATE
USING ( bucket_id = 'sources' );

-- Allow Delete
CREATE POLICY "Permissive Delete for sources bucket"
ON storage.objects FOR DELETE
USING ( bucket_id = 'sources' );

-- Note: We are allowing ALL operations for ANYONE (anon) on this bucket.
-- Ideally, you'd restrict by folder name matching user ID, e.g.:
-- (storage.foldername(name))[1] = auth.uid()::text 
-- But since we don't have auth.uid() populated for Logto users yet, we use permissive.
