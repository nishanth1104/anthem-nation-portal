-- Projects data layer: one migration to align DB with app
-- Keeps schema simple, RLS by account_id, indexes for list/get, testable
-- Run: supabase db push  OR  paste in SQL Editor

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Ensure helper exists (account_id for current user)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_account_id()
RETURNS UUID AS $$
  SELECT account_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- -----------------------------------------------------------------------------
-- 2. Projects: add any columns the app expects (idempotent)
-- -----------------------------------------------------------------------------
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS editor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS pipeline_step INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS estimated_clips INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivered_clips INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS client_email TEXT,
  ADD COLUMN IF NOT EXISTS assigned_editor_name TEXT,
  ADD COLUMN IF NOT EXISTS health_status TEXT NOT NULL DEFAULT 'on_track',
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS sla_due_date TIMESTAMPTZ;

-- Allow app status 'draft' (app sends active | draft)
ALTER TABLE public.projects DROP CONSTRAINT IF EXISTS projects_status_check;
ALTER TABLE public.projects ADD CONSTRAINT projects_status_check
  CHECK (status IN ('active', 'paused', 'archived', 'draft'));

-- Constrain health_status and priority
ALTER TABLE public.projects DROP CONSTRAINT IF EXISTS projects_health_status_check;
ALTER TABLE public.projects ADD CONSTRAINT projects_health_status_check
  CHECK (health_status IN ('on_track', 'at_risk', 'blocked'));

ALTER TABLE public.projects DROP CONSTRAINT IF EXISTS projects_priority_check;
ALTER TABLE public.projects ADD CONSTRAINT projects_priority_check
  CHECK (priority IN ('normal', 'rush'));

-- -----------------------------------------------------------------------------
-- 3. Indexes for list (by account) and get (by id)
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_projects_account_created
  ON public.projects (account_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_projects_editor
  ON public.projects (editor_id) WHERE editor_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 4. updated_at trigger
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.projects_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_projects_updated_at ON public.projects;
CREATE TRIGGER set_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.projects_updated_at();

-- -----------------------------------------------------------------------------
-- 5. RLS: projects scoped by account_id (current user's account)
-- -----------------------------------------------------------------------------
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "projects_select" ON public.projects;
CREATE POLICY "projects_select" ON public.projects
  FOR SELECT USING (account_id = public.current_account_id());

DROP POLICY IF EXISTS "projects_insert" ON public.projects;
CREATE POLICY "projects_insert" ON public.projects
  FOR INSERT WITH CHECK (
    account_id = public.current_account_id()
    AND account_id IS NOT NULL
  );

DROP POLICY IF EXISTS "projects_update" ON public.projects;
CREATE POLICY "projects_update" ON public.projects
  FOR UPDATE USING (account_id = public.current_account_id());

DROP POLICY IF EXISTS "projects_delete" ON public.projects;
CREATE POLICY "projects_delete" ON public.projects
  FOR DELETE USING (account_id = public.current_account_id());

-- Admin/editor: allow read-all for users with role admin or editor (optional)
-- Uncomment if you have a role column on profiles and want admin to see all projects:
-- CREATE POLICY "projects_admin_select" ON public.projects
--   FOR SELECT TO authenticated
--   USING (
--     EXISTS (
--       SELECT 1 FROM public.profiles p
--       WHERE p.user_id = auth.uid() AND p.role IN ('admin', 'editor')
--     )
--   );

COMMIT;

-- -----------------------------------------------------------------------------
-- 6. Verification (run manually in SQL Editor after migration)
-- -----------------------------------------------------------------------------
-- As authenticated user with a profile:
--   INSERT INTO projects (account_id, name, content_type, frequency, primary_format, topic, primary_goal, ingestion_method, est_minutes_per_week, dist_mode, status)
--   VALUES (current_account_id(), 'Test Project', 'podcast', 'weekly', 'short', 'Test', 'grow_audience', 'drive', 60, 'self', 'active')
--   RETURNING id, account_id, name, created_at;
--   SELECT * FROM projects WHERE account_id = current_account_id() ORDER BY created_at DESC LIMIT 5;
