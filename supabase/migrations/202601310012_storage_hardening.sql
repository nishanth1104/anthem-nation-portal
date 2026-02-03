-- HARDEN STORAGE BUCKETS & POLICIES
-- Scoped to current_account_id()

-- 1. Create buckets if missing
INSERT INTO storage.buckets (id, name, public)
VALUES ('sources', 'sources', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('deliverables', 'deliverables', false)
ON CONFLICT (id) DO NOTHING;

-- 2. Clean up permissive policies
DROP POLICY IF EXISTS "Permissive Select for sources bucket" ON storage.objects;
DROP POLICY IF EXISTS "Permissive Insert for sources bucket" ON storage.objects;
DROP POLICY IF EXISTS "Permissive Update for sources bucket" ON storage.objects;
DROP POLICY IF EXISTS "Permissive Delete for sources bucket" ON storage.objects;

-- 3. Create Secure Scoped Policies (sources)
CREATE POLICY "sources_select_own" ON storage.objects
FOR SELECT USING (
  bucket_id = 'sources' AND 
  (storage.foldername(name))[1] = public.current_account_id()::text
);

CREATE POLICY "sources_insert_own" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'sources' AND 
  (storage.foldername(name))[1] = public.current_account_id()::text
);

CREATE POLICY "sources_delete_own" ON storage.objects
FOR DELETE USING (
  bucket_id = 'sources' AND 
  (storage.foldername(name))[1] = public.current_account_id()::text
);

-- 4. Create Secure Scoped Policies (deliverables)
CREATE POLICY "deliverables_select_own" ON storage.objects
FOR SELECT USING (
  bucket_id = 'deliverables' AND 
  (storage.foldername(name))[1] = public.current_account_id()::text
);

CREATE POLICY "deliverables_insert_own" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'deliverables' AND 
  (storage.foldername(name))[1] = public.current_account_id()::text
);

CREATE POLICY "deliverables_delete_own" ON storage.objects
FOR DELETE USING (
  bucket_id = 'deliverables' AND 
  (storage.foldername(name))[1] = public.current_account_id()::text
);
