-- Migration: Protocol Sequence Master
-- Created: 2026-02-01
-- Purpose: Complete audit and repair of schema for Project Command Center
-- ensuring ALL referenced columns exist.

BEGIN;

--------------------------------------------------------------------------------
-- 1. REPAIR PROJECTS TABLE (Add Missing Columns)
--------------------------------------------------------------------------------

-- client_email (Missing, causing fatal error)
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS client_email TEXT;

-- assigned_editor_name (Denormalized field referenced in store)
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS assigned_editor_name TEXT;

-- Command Center Fields (Re-verifying existence)
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS health_status TEXT DEFAULT 'on_track', 
ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'normal',       
ADD COLUMN IF NOT EXISTS sla_due_date TIMESTAMPTZ;

-- Ensure Comments
COMMENT ON COLUMN public.projects.health_status IS 'Visual health badge: on_track, at_risk, blocked';
COMMENT ON COLUMN public.projects.priority IS 'Project priority: normal or rush';

--------------------------------------------------------------------------------
-- 2. VERIFY COMMAND CENTER TABLES
--------------------------------------------------------------------------------

-- Project Assignments
CREATE TABLE IF NOT EXISTS public.project_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    role TEXT NOT NULL, 
    user_id UUID REFERENCES auth.users(id), 
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    due_date TIMESTAMPTZ,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMPTZ,
    UNIQUE(project_id, role)
);

-- Project Checklists
CREATE TABLE IF NOT EXISTS public.project_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    step_id INTEGER NOT NULL, 
    item_key TEXT NOT NULL,   
    is_checked BOOLEAN DEFAULT FALSE,
    checked_by UUID REFERENCES auth.users(id),
    checked_at TIMESTAMPTZ,
    UNIQUE(project_id, step_id, item_key)
);

-- Project Blockers
CREATE TABLE IF NOT EXISTS public.project_blockers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    step_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    blocked_by UUID REFERENCES auth.users(id), 
    blocked_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id)
);

-- Project Activity Logs
CREATE TABLE IF NOT EXISTS public.project_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES auth.users(id), 
    action_type TEXT NOT NULL, 
    description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project Notes
CREATE TABLE IF NOT EXISTS public.project_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    note_type TEXT NOT NULL, 
    content TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id),
    UNIQUE(project_id, note_type) 
);

--------------------------------------------------------------------------------
-- 3. ENSURE RLS POLICIES (Idempotent)
--------------------------------------------------------------------------------

-- Helper to safely drop boolean policies if needed, but for now we rely on 
-- IF NOT EXISTS if possible, or simple recreation. SQL doesn't have "CREATE POLICY IF NOT EXISTS".
-- We will DROP and CREATE to be safe and ensure latest logic.

ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated access to assignments" ON public.project_assignments;
CREATE POLICY "Allow authenticated access to assignments" ON public.project_assignments FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE public.project_checklists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated access to checklists" ON public.project_checklists;
CREATE POLICY "Allow authenticated access to checklists" ON public.project_checklists FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE public.project_blockers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated access to blockers" ON public.project_blockers;
CREATE POLICY "Allow authenticated access to blockers" ON public.project_blockers FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE public.project_activity_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated access to logs" ON public.project_activity_logs;
CREATE POLICY "Allow authenticated access to logs" ON public.project_activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER TABLE public.project_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow authenticated access to notes" ON public.project_notes;
CREATE POLICY "Allow authenticated access to notes" ON public.project_notes FOR ALL TO authenticated USING (true) WITH CHECK (true);

COMMIT;

-- Force schema cache reload
NOTIFY pgrst, 'reload config';
