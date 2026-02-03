-- Init Projects Table
-- Created to fix missing table issue during migration reset.

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  name TEXT,
  content_type TEXT,
  frequency TEXT,
  primary_format TEXT,
  topic TEXT,
  primary_goal TEXT,
  audience TEXT,
  hook_style TEXT,
  ingestion_method TEXT,
  drive_link TEXT,
  deliverables_dest TEXT,
  has_archive BOOLEAN DEFAULT false,
  archive_hours INTEGER,
  est_minutes_per_week INTEGER,
  avg_session_length TEXT,
  rush_short_enabled BOOLEAN DEFAULT false,
  rush_long_enabled BOOLEAN DEFAULT false,
  dist_mode TEXT,
  dist_platforms TEXT[],
  distribution_status TEXT,
  oauth_connected BOOLEAN DEFAULT false,
  pending_access BOOLEAN DEFAULT false,
  calendar_enabled BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'draft'
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
