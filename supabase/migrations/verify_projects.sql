-- Verify projects data layer (run in SQL Editor after applying migrations)
-- Requires: authenticated user with a profile and account_id set

-- 1. Check current_account_id() returns your account
SELECT public.current_account_id() AS my_account_id;

-- 2. List projects for your account (should only see your rows)
SELECT id, account_id, name, status, created_at
FROM public.projects
WHERE account_id = public.current_account_id()
ORDER BY created_at DESC
LIMIT 10;

-- 3. Optional: insert a test project (replace with your account_id if current_account_id() is null)
-- INSERT INTO public.projects (
--   account_id, name, content_type, frequency, primary_format, topic, primary_goal,
--   ingestion_method, est_minutes_per_week, dist_mode, status
-- ) VALUES (
--   public.current_account_id(),
--   'Verify Test Project',
--   'podcast', 'weekly', 'short', 'Test topic', 'grow_audience',
--   'drive', 60, 'self', 'active'
-- ) RETURNING id, name, created_at;

-- 4. Optional: delete test project after verification
-- DELETE FROM public.projects WHERE name = 'Verify Test Project';
