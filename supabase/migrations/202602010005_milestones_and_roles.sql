-- Migration: Add project_milestones and webhooks tables
-- Created: 2026-02-01

-- Create project_milestones table
CREATE TABLE IF NOT EXISTS public.project_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    target_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create webhooks table (for Relay integration)
CREATE TABLE IF NOT EXISTS public.webhooks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url TEXT NOT NULL,
    event_type TEXT NOT NULL, -- e.g., 'user_registered', 'payment_success', 'video_delivered'
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for project_milestones
-- 1. Clients can view milestones for their own project
CREATE POLICY "Clients can view milestones for their projects"
ON public.project_milestones
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.projects p
        JOIN public.profiles pr ON pr.account_id = p.account_id
        WHERE p.id = project_milestones.project_id
        AND pr.user_id = auth.uid()
    )
);

-- 2. Admins and Editors can manage all milestones
CREATE POLICY "Admins and Editors can manage milestones"
ON public.project_milestones
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND (role = 'admin' OR role = 'editor')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND (role = 'admin' OR role = 'editor')
    )
);

-- RLS Policies for webhooks
-- 1. Only Admins can manage webhook configurations
CREATE POLICY "Admins can manage webhooks"
ON public.webhooks
FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role = 'admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid()
        AND role = 'admin'
    )
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_milestones_project_id ON public.project_milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_event_type ON public.webhooks(event_type) WHERE is_active = true;
