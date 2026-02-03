-- RBAC & RLS Hardening
-- - Standardize on a single helper family under app.*
-- - Add a staff gate (admin/editor) enforced in the database
-- - Lock internal command-center tables to staff only
-- - Tighten notifications INSERT so only staff (or service_role) can create rows

BEGIN;

-- 1) Helper schema & functions
CREATE SCHEMA IF NOT EXISTS app;

-- Resolve the current user's role from profiles
-- NOTE: profiles.user_id matches auth.users.id
CREATE OR REPLACE FUNCTION app.current_profile_role()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1
$$;

-- Staff = admin or editor
CREATE OR REPLACE FUNCTION app.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(app.current_profile_role() IN ('admin', 'editor'), FALSE)
$$;

-- Canonical account resolver (app-scoped helper)
-- Uses profiles.account_id as the source of truth.
CREATE OR REPLACE FUNCTION app.current_account_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT p.account_id
  FROM public.profiles p
  WHERE p.user_id = auth.uid()
  LIMIT 1
$$;


-- 2) INTERNAL TABLES: project_* (command center)
-- Lock these to staff-only at the DB layer.

-- project_assignments
ALTER TABLE IF EXISTS public.project_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated access to assignments" ON public.project_assignments;

CREATE POLICY "project_assignments_staff_only"
ON public.project_assignments
FOR ALL
TO authenticated
USING (app.is_staff())
WITH CHECK (app.is_staff());


-- project_checklists
ALTER TABLE IF EXISTS public.project_checklists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated access to checklists" ON public.project_checklists;

CREATE POLICY "project_checklists_staff_only"
ON public.project_checklists
FOR ALL
TO authenticated
USING (app.is_staff())
WITH CHECK (app.is_staff());


-- project_blockers
ALTER TABLE IF EXISTS public.project_blockers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated access to blockers" ON public.project_blockers;

CREATE POLICY "project_blockers_staff_only"
ON public.project_blockers
FOR ALL
TO authenticated
USING (app.is_staff())
WITH CHECK (app.is_staff());


-- project_activity_logs
ALTER TABLE IF EXISTS public.project_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated access to logs" ON public.project_activity_logs;

CREATE POLICY "project_activity_logs_staff_only"
ON public.project_activity_logs
FOR ALL
TO authenticated
USING (app.is_staff())
WITH CHECK (app.is_staff());


-- project_notes
ALTER TABLE IF EXISTS public.project_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated access to notes" ON public.project_notes;

CREATE POLICY "project_notes_staff_only"
ON public.project_notes
FOR ALL
TO authenticated
USING (app.is_staff())
WITH CHECK (app.is_staff());


-- 3) NOTIFICATIONS: tighten INSERT to staff-only
-- Existing policies already scope SELECT/UPDATE to auth.uid() = user_id.

ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_insert_notifications" ON public.notifications;

CREATE POLICY "notifications_staff_insert"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (app.is_staff());


COMMIT;

-- Reload PostgREST config so new functions/policies are picked up.
NOTIFY pgrst, 'reload config';

