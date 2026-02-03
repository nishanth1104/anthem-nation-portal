-- Migration: Client Notes System
-- Allows clients to leave notes on projects that get emailed to editors

-- Create client_notes table
CREATE TABLE IF NOT EXISTS public.client_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_from_client BOOLEAN NOT NULL DEFAULT true,
    is_read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_client_notes_project_id ON public.client_notes(project_id);
CREATE INDEX IF NOT EXISTS idx_client_notes_user_id ON public.client_notes(user_id);
CREATE INDEX IF NOT EXISTS idx_client_notes_created_at ON public.client_notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_client_notes_unread ON public.client_notes(project_id, is_read) WHERE is_read = false;

-- Enable RLS
ALTER TABLE public.client_notes ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Clients can create notes on their own projects
CREATE POLICY "clients_can_create_notes_on_own_projects"
ON public.client_notes
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.projects p
        JOIN public.profiles pr ON pr.account_id = p.account_id
        WHERE p.id = project_id
        AND pr.user_id = auth.uid()
        AND pr.role = 'client'
    )
);

-- Clients can view notes on their own projects
CREATE POLICY "clients_can_view_notes_on_own_projects"
ON public.client_notes
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.projects p
        JOIN public.profiles pr ON pr.account_id = p.account_id
        WHERE p.id = project_id
        AND pr.user_id = auth.uid()
    )
);

-- Editors and admins can view all notes
CREATE POLICY "editors_admins_can_view_all_notes"
ON public.client_notes
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role IN ('editor', 'admin')
    )
);

-- Editors and admins can mark notes as read
CREATE POLICY "editors_admins_can_update_notes"
ON public.client_notes
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role IN ('editor', 'admin')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role IN ('editor', 'admin')
    )
);

-- Create long_form_videos table for storing project long-form video metadata
CREATE TABLE IF NOT EXISTS public.long_form_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    thumbnail_url TEXT,
    duration INTEGER NOT NULL DEFAULT 0, -- seconds
    upload_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    drive_url TEXT,
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'ready', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_long_form_videos_project_id ON public.long_form_videos(project_id);

-- Enable RLS on long_form_videos
ALTER TABLE public.long_form_videos ENABLE ROW LEVEL SECURITY;

-- Everyone authenticated can view long form videos (project access controlled at app level)
CREATE POLICY "authenticated_can_view_long_form_videos"
ON public.long_form_videos
FOR SELECT
TO authenticated
USING (true);

-- Editors and admins can manage long form videos
CREATE POLICY "editors_admins_can_manage_long_form_videos"
ON public.long_form_videos
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role IN ('editor', 'admin')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role IN ('editor', 'admin')
    )
);

-- Create short_form_videos table
CREATE TABLE IF NOT EXISTS public.short_form_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    thumbnail_url TEXT,
    duration INTEGER NOT NULL DEFAULT 0, -- seconds
    platform TEXT NOT NULL CHECK (platform IN ('Instagram Reel', 'TikTok', 'YouTube Short', 'Instagram Story', 'LinkedIn', 'X')),
    upload_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    drive_url TEXT,
    status TEXT NOT NULL DEFAULT 'editing' CHECK (status IN ('editing', 'review', 'approved', 'delivered')),
    caption_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_short_form_videos_project_id ON public.short_form_videos(project_id);
CREATE INDEX IF NOT EXISTS idx_short_form_videos_platform ON public.short_form_videos(platform);

-- Enable RLS on short_form_videos
ALTER TABLE public.short_form_videos ENABLE ROW LEVEL SECURITY;

-- Everyone authenticated can view short form videos
CREATE POLICY "authenticated_can_view_short_form_videos"
ON public.short_form_videos
FOR SELECT
TO authenticated
USING (true);

-- Editors and admins can manage short form videos
CREATE POLICY "editors_admins_can_manage_short_form_videos"
ON public.short_form_videos
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role IN ('editor', 'admin')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role IN ('editor', 'admin')
    )
);

-- Grant permissions
GRANT SELECT, INSERT ON public.client_notes TO authenticated;
GRANT UPDATE (is_read) ON public.client_notes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.long_form_videos TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.short_form_videos TO authenticated;
