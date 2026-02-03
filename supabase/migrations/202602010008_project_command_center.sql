-- Migration: Project Command Center Schema
-- Created: 2026-02-01
-- Purpose: Support new "Command Center" features: assignments, checklists, blockers, logs.

BEGIN;

-- 1. Enhance Projects Table
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS health_status TEXT DEFAULT 'on_track', -- on_track, at_risk, blocked
ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'normal',       -- normal, rush
ADD COLUMN IF NOT EXISTS sla_due_date TIMESTAMPTZ;

COMMENT ON COLUMN public.projects.health_status IS 'Visual health badge: on_track, at_risk, blocked';
COMMENT ON COLUMN public.projects.priority IS 'Project priority: normal or rush';

-- 2. Project Assignments (Robust Tracking)
CREATE TABLE IF NOT EXISTS public.project_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    role TEXT NOT NULL, -- 'editor', 'backup_editor', 'qa', 'ops'
    user_id UUID REFERENCES auth.users(id), -- The assignee
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    due_date TIMESTAMPTZ,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_at TIMESTAMPTZ,
    UNIQUE(project_id, role) -- One active assignment per role per project (simplify for now)
);

-- 3. Project Checklists (Step Gates)
CREATE TABLE IF NOT EXISTS public.project_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    step_id INTEGER NOT NULL, -- 1=Ingestion, 2=Editing, etc.
    item_key TEXT NOT NULL,   -- 'content_received', 'brief_confirmed', etc.
    is_checked BOOLEAN DEFAULT FALSE,
    checked_by UUID REFERENCES auth.users(id),
    checked_at TIMESTAMPTZ,
    UNIQUE(project_id, step_id, item_key)
);

-- 4. Project Blockers (Active Issues)
CREATE TABLE IF NOT EXISTS public.project_blockers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    step_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    blocked_by UUID REFERENCES auth.users(id), -- Who reported it
    blocked_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id)
);

-- 5. Project Activity Logs (Audit Trail)
CREATE TABLE IF NOT EXISTS public.project_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES auth.users(id), -- Who did it
    action_type TEXT NOT NULL, -- 'status_change', 'assignment', 'blocker', 'comment', 'upload'
    description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Project Notes (Pinned)
CREATE TABLE IF NOT EXISTS public.project_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    note_type TEXT NOT NULL, -- 'internal', 'client_facing'
    content TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id),
    UNIQUE(project_id, note_type) -- One pinned note of each type per project
);

-- Enable RLS (Policies to be refined, but basic access for auth users for now)
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_blockers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_notes ENABLE ROW LEVEL SECURITY;

-- Basic Policy: Authenticated users can read/write (since mostly internal admin/editor tool)
-- Refine this later for Customer restrictions (e.g. Clients can only see client_facing notes)

CREATE POLICY "Allow authenticated access to assignments" ON public.project_assignments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated access to checklists" ON public.project_checklists FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated access to blockers" ON public.project_blockers FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated access to logs" ON public.project_activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow authenticated access to notes" ON public.project_notes FOR ALL TO authenticated USING (true) WITH CHECK (true);


-- 7. Trigger to Auto-Log Activity (Optional efficiency)
-- Creating a simple function to insert log would be good, but for now we'll handle logging in the APP logic 
-- to customize the messages better.

COMMIT;

-- Reload schema
NOTIFY pgrst, 'reload config';
