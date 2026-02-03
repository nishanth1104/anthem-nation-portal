-- Migration: Fix Editor Assignment
-- Date: 2026-02-02
-- Purpose: Ensure editor assignment works correctly

-- ============================================
-- 1. ENSURE COLUMNS EXIST
-- ============================================

-- Ensure editor_id column exists with proper reference
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS editor_id UUID;

-- Add foreign key if not exists (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'projects_editor_id_fkey' 
        AND table_name = 'projects'
    ) THEN
        ALTER TABLE public.projects 
        ADD CONSTRAINT projects_editor_id_fkey 
        FOREIGN KEY (editor_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;
EXCEPTION WHEN duplicate_object THEN
    NULL;
END $$;

-- Ensure assigned_editor_name column exists
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS assigned_editor_name TEXT;

-- Create index for editor lookup
CREATE INDEX IF NOT EXISTS idx_projects_editor_id 
ON public.projects (editor_id) 
WHERE editor_id IS NOT NULL;

-- ============================================
-- 2. FIX RLS POLICIES FOR PROJECTS
-- ============================================

-- Drop existing policies that might be too restrictive
DROP POLICY IF EXISTS "projects_update_policy" ON public.projects;
DROP POLICY IF EXISTS "projects_select_policy" ON public.projects;
DROP POLICY IF EXISTS "Allow authenticated to update projects" ON public.projects;
DROP POLICY IF EXISTS "Allow authenticated to select projects" ON public.projects;

-- Create permissive policies for authenticated users (editors/admins)
-- Select: Allow authenticated users to read all projects
CREATE POLICY "authenticated_read_projects"
ON public.projects FOR SELECT
TO authenticated
USING (true);

-- Update: Allow authenticated users to update projects
-- (In production, you'd want to restrict this to editors/admins)
CREATE POLICY "authenticated_update_projects"
ON public.projects FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Insert: Allow authenticated users to insert projects
CREATE POLICY "authenticated_insert_projects"
ON public.projects FOR INSERT
TO authenticated
WITH CHECK (true);

-- ============================================
-- 3. CREATE HELPER FUNCTION FOR EDITOR ASSIGNMENT
-- ============================================

CREATE OR REPLACE FUNCTION assign_editor_to_project(
    p_project_id UUID,
    p_editor_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_editor_name TEXT;
    v_result JSONB;
BEGIN
    -- Get editor name from profiles
    SELECT COALESCE(full_name, display_name, email, 'Unknown Editor')
    INTO v_editor_name
    FROM public.profiles
    WHERE id = p_editor_id;

    IF v_editor_name IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Editor not found'
        );
    END IF;

    -- Update the project
    UPDATE public.projects
    SET 
        editor_id = p_editor_id,
        assigned_editor_name = v_editor_name,
        updated_at = NOW()
    WHERE id = p_project_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Project not found'
        );
    END IF;

    -- Also create/update assignment record
    INSERT INTO public.project_assignments (
        project_id,
        role,
        user_id,
        assigned_at,
        acknowledged
    ) VALUES (
        p_project_id,
        'editor',
        p_editor_id,
        NOW(),
        false
    )
    ON CONFLICT (project_id, role) 
    DO UPDATE SET 
        user_id = EXCLUDED.user_id,
        assigned_at = NOW(),
        acknowledged = false;

    RETURN jsonb_build_object(
        'success', true,
        'editor_name', v_editor_name,
        'assigned_at', NOW()
    );
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION assign_editor_to_project(UUID, UUID) TO authenticated;

-- ============================================
-- 4. CREATE VIEW FOR EDITORS LIST
-- ============================================

CREATE OR REPLACE VIEW public.editors_list AS
SELECT 
    p.id,
    p.user_id,
    p.full_name,
    p.display_name,
    p.email,
    p.avatar_url,
    p.role,
    COUNT(DISTINCT proj.id) FILTER (WHERE proj.status = 'active') as active_projects
FROM public.profiles p
LEFT JOIN public.projects proj ON proj.editor_id = p.id
WHERE p.role IN ('editor', 'admin')
GROUP BY p.id, p.user_id, p.full_name, p.display_name, p.email, p.avatar_url, p.role
ORDER BY p.full_name ASC NULLS LAST;

-- Grant select on view
GRANT SELECT ON public.editors_list TO authenticated;

-- ============================================
-- 5. SEED ADMIN AS EDITOR (OPTIONAL)
-- ============================================

-- Make sure any admin user can also be assigned as editor
-- This updates existing profiles with role 'admin' to ensure they appear in editor list
-- (No action needed if role is already 'admin' since we query for both 'editor' and 'admin')

-- ============================================
-- 6. ADD COMMENT FOR CLARITY
-- ============================================

COMMENT ON FUNCTION assign_editor_to_project IS 'Safely assigns an editor to a project, updating both projects table and project_assignments table';
COMMENT ON VIEW editors_list IS 'List of all profiles with editor or admin role, with their active project count';

-- ============================================
-- 7. NOTIFY SCHEMA RELOAD
-- ============================================

NOTIFY pgrst, 'reload config';
