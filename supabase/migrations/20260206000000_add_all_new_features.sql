-- Migration: Add all new features for Anthem Nation Portal
-- Created: 2026-02-06
-- Features: Client approval, analytics, calendar, brand kits, social posting, AI enhancements,
--           performance tracking, templates, collaboration, workflows

-- =============================================================================
-- Feature 1: Client Approval Workflow
-- =============================================================================

CREATE TABLE IF NOT EXISTS deliverable_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid REFERENCES media_deliverables(id) ON DELETE CASCADE,
  reviewer_user_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE,
  status text CHECK (status IN ('pending', 'approved', 'changes_requested')) NOT NULL DEFAULT 'pending',
  feedback text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);

CREATE TABLE IF NOT EXISTS deliverable_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid REFERENCES media_deliverables(id) ON DELETE CASCADE,
  version_number integer NOT NULL,
  storage_path text NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(deliverable_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_deliverable_reviews_deliverable ON deliverable_reviews(deliverable_id);
CREATE INDEX IF NOT EXISTS idx_deliverable_reviews_reviewer ON deliverable_reviews(reviewer_user_id);
CREATE INDEX IF NOT EXISTS idx_deliverable_reviews_status ON deliverable_reviews(status);
CREATE INDEX IF NOT EXISTS idx_deliverable_revisions_deliverable ON deliverable_revisions(deliverable_id);

-- =============================================================================
-- Feature 3: Content Calendar
-- =============================================================================

CREATE TABLE IF NOT EXISTS content_calendar_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid REFERENCES accounts(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  scheduled_date date NOT NULL,
  deliverable_id uuid REFERENCES media_deliverables(id) ON DELETE SET NULL,
  status text CHECK (status IN ('planned', 'in_progress', 'completed', 'published')) NOT NULL DEFAULT 'planned',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_calendar_entries_account ON content_calendar_entries(account_id);
CREATE INDEX IF NOT EXISTS idx_calendar_entries_date ON content_calendar_entries(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_calendar_entries_status ON content_calendar_entries(status);
CREATE INDEX IF NOT EXISTS idx_calendar_entries_project ON content_calendar_entries(project_id);

-- =============================================================================
-- Feature 4: Brand Kit Management
-- =============================================================================

CREATE TABLE IF NOT EXISTS brand_kits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid REFERENCES accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  logo_url text,
  primary_color text,
  secondary_color text,
  accent_color text,
  font_family text,
  font_url text,
  style_guide_url text,
  template_preferences jsonb DEFAULT '{}'::jsonb,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(account_id, name)
);

CREATE TABLE IF NOT EXISTS brand_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_kit_id uuid REFERENCES brand_kits(id) ON DELETE CASCADE,
  asset_type text CHECK (asset_type IN ('logo', 'watermark', 'intro', 'outro', 'music', 'font', 'graphic', 'overlay')) NOT NULL,
  asset_name text NOT NULL,
  storage_path text NOT NULL,
  file_size_bytes integer,
  duration_seconds numeric(10,2),
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_brand_kits_account ON brand_kits(account_id);
CREATE INDEX IF NOT EXISTS idx_brand_kits_active ON brand_kits(is_active);
CREATE INDEX IF NOT EXISTS idx_brand_assets_kit ON brand_assets(brand_kit_id);
CREATE INDEX IF NOT EXISTS idx_brand_assets_type ON brand_assets(asset_type);

-- =============================================================================
-- Feature 5: Social Media Auto-Posting
-- =============================================================================

CREATE TABLE IF NOT EXISTS scheduled_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid REFERENCES media_deliverables(id) ON DELETE CASCADE,
  account_id uuid REFERENCES accounts(id) ON DELETE CASCADE,
  platform text CHECK (platform IN ('tiktok', 'instagram', 'youtube', 'x', 'facebook', 'linkedin')) NOT NULL,
  scheduled_time timestamptz NOT NULL,
  post_caption text,
  hashtags text[] DEFAULT ARRAY[]::text[],
  status text CHECK (status IN ('scheduled', 'publishing', 'published', 'failed', 'cancelled')) NOT NULL DEFAULT 'scheduled',
  published_url text,
  published_at timestamptz,
  error_message text,
  retry_count integer DEFAULT 0,
  max_retries integer DEFAULT 3,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scheduled_posts_deliverable ON scheduled_posts(deliverable_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_account ON scheduled_posts(account_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_status ON scheduled_posts(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_scheduled_time ON scheduled_posts(scheduled_time);
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_platform ON scheduled_posts(platform);

-- =============================================================================
-- Feature 6: AI Video Enhancements
-- =============================================================================

-- Add AI-related columns to media_deliverables
ALTER TABLE media_deliverables
ADD COLUMN IF NOT EXISTS caption_file_url text,
ADD COLUMN IF NOT EXISTS thumbnail_url text,
ADD COLUMN IF NOT EXISTS ai_metadata jsonb DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS ai_processing_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid REFERENCES media_deliverables(id) ON DELETE CASCADE,
  job_type text CHECK (job_type IN ('captions', 'thumbnails', 'clip_suggestions', 'scene_detection', 'transcription')) NOT NULL,
  status text CHECK (status IN ('pending', 'processing', 'completed', 'failed')) NOT NULL DEFAULT 'pending',
  progress_percent integer DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  result_data jsonb,
  error_message text,
  processing_time_seconds integer,
  created_at timestamptz DEFAULT now(),
  started_at timestamptz,
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_ai_jobs_deliverable ON ai_processing_jobs(deliverable_id);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_status ON ai_processing_jobs(status);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_type ON ai_processing_jobs(job_type);
CREATE INDEX IF NOT EXISTS idx_ai_jobs_created ON ai_processing_jobs(created_at);

-- =============================================================================
-- Feature 7: Performance Tracking
-- =============================================================================

CREATE TABLE IF NOT EXISTS social_post_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scheduled_post_id uuid REFERENCES scheduled_posts(id) ON DELETE CASCADE,
  platform text NOT NULL,
  views integer DEFAULT 0,
  likes integer DEFAULT 0,
  comments integer DEFAULT 0,
  shares integer DEFAULT 0,
  saves integer DEFAULT 0,
  engagement_rate numeric(5,2),
  reach integer DEFAULT 0,
  impressions integer DEFAULT 0,
  watch_time_minutes integer DEFAULT 0,
  average_watch_percentage numeric(5,2),
  fetched_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_post_analytics_post ON social_post_analytics(scheduled_post_id);
CREATE INDEX IF NOT EXISTS idx_post_analytics_fetched ON social_post_analytics(fetched_at);
CREATE INDEX IF NOT EXISTS idx_post_analytics_platform ON social_post_analytics(platform);

-- =============================================================================
-- Feature 8: Template Library
-- =============================================================================

CREATE TABLE IF NOT EXISTS video_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text,
  description text,
  thumbnail_url text,
  preview_video_url text,
  template_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_public boolean DEFAULT true,
  is_premium boolean DEFAULT false,
  created_by uuid REFERENCES profiles(user_id) ON DELETE SET NULL,
  usage_count integer DEFAULT 0,
  average_rating numeric(3,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS template_parameters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid REFERENCES video_templates(id) ON DELETE CASCADE,
  parameter_name text NOT NULL,
  parameter_type text CHECK (parameter_type IN ('text', 'color', 'number', 'boolean', 'select', 'image', 'video')) NOT NULL,
  default_value text,
  description text,
  options jsonb,
  min_value numeric,
  max_value numeric,
  is_required boolean DEFAULT false,
  sort_order integer DEFAULT 0
);

CREATE TABLE IF NOT EXISTS template_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid REFERENCES video_templates(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE,
  rating integer CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  review_text text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(template_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_templates_category ON video_templates(category);
CREATE INDEX IF NOT EXISTS idx_templates_public ON video_templates(is_public);
CREATE INDEX IF NOT EXISTS idx_templates_created_by ON video_templates(created_by);
CREATE INDEX IF NOT EXISTS idx_templates_usage ON video_templates(usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_template_params_template ON template_parameters(template_id);
CREATE INDEX IF NOT EXISTS idx_template_ratings_template ON template_ratings(template_id);

-- =============================================================================
-- Feature 9: Real-time Collaboration
-- =============================================================================

CREATE TABLE IF NOT EXISTS video_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid REFERENCES media_deliverables(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE,
  timestamp_seconds numeric(10,2) NOT NULL CHECK (timestamp_seconds >= 0),
  comment_text text NOT NULL,
  is_resolved boolean DEFAULT false,
  resolved_at timestamptz,
  resolved_by uuid REFERENCES profiles(user_id) ON DELETE SET NULL,
  parent_comment_id uuid REFERENCES video_comments(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS active_viewers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deliverable_id uuid REFERENCES media_deliverables(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(user_id) ON DELETE CASCADE,
  last_seen_at timestamptz DEFAULT now(),
  current_timestamp_seconds numeric(10,2),
  UNIQUE(deliverable_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_video_comments_deliverable ON video_comments(deliverable_id);
CREATE INDEX IF NOT EXISTS idx_video_comments_user ON video_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_video_comments_parent ON video_comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_video_comments_timestamp ON video_comments(timestamp_seconds);
CREATE INDEX IF NOT EXISTS idx_video_comments_resolved ON video_comments(is_resolved);
CREATE INDEX IF NOT EXISTS idx_active_viewers_deliverable ON active_viewers(deliverable_id);
CREATE INDEX IF NOT EXISTS idx_active_viewers_last_seen ON active_viewers(last_seen_at);

-- =============================================================================
-- Feature 10: Automated Workflows
-- =============================================================================

CREATE TABLE IF NOT EXISTS automation_workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid REFERENCES accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  trigger_type text NOT NULL,
  trigger_conditions jsonb DEFAULT '{}'::jsonb,
  actions jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean DEFAULT true,
  execution_count integer DEFAULT 0,
  last_executed_at timestamptz,
  created_by uuid REFERENCES profiles(user_id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workflow_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid REFERENCES automation_workflows(id) ON DELETE CASCADE,
  triggered_by text,
  trigger_data jsonb,
  status text CHECK (status IN ('pending', 'running', 'completed', 'failed', 'cancelled')) NOT NULL DEFAULT 'pending',
  execution_log jsonb DEFAULT '[]'::jsonb,
  error_message text,
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_workflows_account ON automation_workflows(account_id);
CREATE INDEX IF NOT EXISTS idx_workflows_active ON automation_workflows(is_active);
CREATE INDEX IF NOT EXISTS idx_workflows_trigger_type ON automation_workflows(trigger_type);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_workflow ON workflow_executions(workflow_id);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_status ON workflow_executions(status);
CREATE INDEX IF NOT EXISTS idx_workflow_executions_started ON workflow_executions(started_at);

-- =============================================================================
-- Row Level Security (RLS) Policies
-- =============================================================================

-- Enable RLS on all new tables
ALTER TABLE deliverable_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliverable_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_calendar_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_processing_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_post_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_parameters ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_viewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_executions ENABLE ROW LEVEL SECURITY;

-- Deliverable Reviews: Users can view reviews for their deliverables
CREATE POLICY "Users can view own deliverable reviews" ON deliverable_reviews
  FOR SELECT
  USING (
    reviewer_user_id = auth.uid() OR
    deliverable_id IN (
      SELECT md.id FROM media_deliverables md
      JOIN projects p ON md.project_id = p.id
      JOIN profiles prof ON p.account_id = prof.account_id
      WHERE prof.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create reviews for their deliverables" ON deliverable_reviews
  FOR INSERT
  WITH CHECK (reviewer_user_id = auth.uid());

CREATE POLICY "Users can update own reviews" ON deliverable_reviews
  FOR UPDATE
  USING (reviewer_user_id = auth.uid());

-- Deliverable Revisions: Account members can view revisions
CREATE POLICY "Account members can view revisions" ON deliverable_revisions
  FOR SELECT
  USING (
    deliverable_id IN (
      SELECT md.id FROM media_deliverables md
      JOIN projects p ON md.project_id = p.id
      JOIN profiles prof ON p.account_id = prof.account_id
      WHERE prof.user_id = auth.uid()
    )
  );

CREATE POLICY "Account members can create revisions" ON deliverable_revisions
  FOR INSERT
  WITH CHECK (
    deliverable_id IN (
      SELECT md.id FROM media_deliverables md
      JOIN projects p ON md.project_id = p.id
      JOIN profiles prof ON p.account_id = prof.account_id
      WHERE prof.user_id = auth.uid()
    )
  );

-- Calendar Entries: Account members can manage their calendar
CREATE POLICY "Account members can manage calendar" ON content_calendar_entries
  FOR ALL
  USING (
    account_id IN (SELECT account_id FROM profiles WHERE user_id = auth.uid())
  );

-- Brand Kits: Account members can manage their brand kits
CREATE POLICY "Account members can manage brand kits" ON brand_kits
  FOR ALL
  USING (
    account_id IN (SELECT account_id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Account members can manage brand assets" ON brand_assets
  FOR ALL
  USING (
    brand_kit_id IN (
      SELECT id FROM brand_kits
      WHERE account_id IN (SELECT account_id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- Scheduled Posts: Account members can manage their posts
CREATE POLICY "Account members can manage scheduled posts" ON scheduled_posts
  FOR ALL
  USING (
    account_id IN (SELECT account_id FROM profiles WHERE user_id = auth.uid())
  );

-- AI Processing Jobs: Account members can view jobs for their deliverables
CREATE POLICY "Account members can view AI jobs" ON ai_processing_jobs
  FOR SELECT
  USING (
    deliverable_id IN (
      SELECT md.id FROM media_deliverables md
      JOIN projects p ON md.project_id = p.id
      JOIN profiles prof ON p.account_id = prof.account_id
      WHERE prof.user_id = auth.uid()
    )
  );

CREATE POLICY "Account members can create AI jobs" ON ai_processing_jobs
  FOR INSERT
  WITH CHECK (
    deliverable_id IN (
      SELECT md.id FROM media_deliverables md
      JOIN projects p ON md.project_id = p.id
      JOIN profiles prof ON p.account_id = prof.account_id
      WHERE prof.user_id = auth.uid()
    )
  );

-- Post Analytics: Account members can view analytics
CREATE POLICY "Account members can view post analytics" ON social_post_analytics
  FOR SELECT
  USING (
    scheduled_post_id IN (
      SELECT id FROM scheduled_posts
      WHERE account_id IN (SELECT account_id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- Templates: Everyone can view public templates, creators can manage their own
CREATE POLICY "Anyone can view public templates" ON video_templates
  FOR SELECT
  USING (is_public = true OR created_by = auth.uid());

CREATE POLICY "Users can create templates" ON video_templates
  FOR INSERT
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Creators can update own templates" ON video_templates
  FOR UPDATE
  USING (created_by = auth.uid());

CREATE POLICY "Creators can delete own templates" ON video_templates
  FOR DELETE
  USING (created_by = auth.uid());

CREATE POLICY "Anyone can view template parameters" ON template_parameters
  FOR SELECT
  USING (
    template_id IN (SELECT id FROM video_templates WHERE is_public = true OR created_by = auth.uid())
  );

CREATE POLICY "Template creators can manage parameters" ON template_parameters
  FOR ALL
  USING (
    template_id IN (SELECT id FROM video_templates WHERE created_by = auth.uid())
  );

CREATE POLICY "Users can manage own template ratings" ON template_ratings
  FOR ALL
  USING (user_id = auth.uid());

-- Video Comments: Account members can manage comments on their deliverables
CREATE POLICY "Users can view comments on accessible deliverables" ON video_comments
  FOR SELECT
  USING (
    deliverable_id IN (
      SELECT md.id FROM media_deliverables md
      JOIN projects p ON md.project_id = p.id
      JOIN profiles prof ON p.account_id = prof.account_id
      WHERE prof.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create comments" ON video_comments
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own comments" ON video_comments
  FOR UPDATE
  USING (user_id = auth.uid() OR deliverable_id IN (
    SELECT md.id FROM media_deliverables md
    JOIN projects p ON md.project_id = p.id
    JOIN profiles prof ON p.account_id = prof.account_id
    WHERE prof.user_id = auth.uid() AND prof.role IN ('admin', 'editor')
  ));

CREATE POLICY "Users can delete own comments" ON video_comments
  FOR DELETE
  USING (user_id = auth.uid());

-- Active Viewers: Users can update their own viewing status
CREATE POLICY "Users can manage own viewer status" ON active_viewers
  FOR ALL
  USING (user_id = auth.uid());

-- Workflows: Account members can manage their workflows
CREATE POLICY "Account members can manage workflows" ON automation_workflows
  FOR ALL
  USING (
    account_id IN (SELECT account_id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Account members can view workflow executions" ON workflow_executions
  FOR SELECT
  USING (
    workflow_id IN (
      SELECT id FROM automation_workflows
      WHERE account_id IN (SELECT account_id FROM profiles WHERE user_id = auth.uid())
    )
  );

-- =============================================================================
-- Utility Functions
-- =============================================================================

-- Function to update template average rating
CREATE OR REPLACE FUNCTION update_template_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE video_templates
  SET average_rating = (
    SELECT AVG(rating)::numeric(3,2)
    FROM template_ratings
    WHERE template_id = NEW.template_id
  )
  WHERE id = NEW.template_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER template_rating_updated
  AFTER INSERT OR UPDATE ON template_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_template_rating();

-- Function to increment template usage count
CREATE OR REPLACE FUNCTION increment_template_usage()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE video_templates
  SET usage_count = usage_count + 1
  WHERE id = NEW.template_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to increment workflow execution count
CREATE OR REPLACE FUNCTION increment_workflow_execution_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE automation_workflows
  SET
    execution_count = execution_count + 1,
    last_executed_at = NEW.started_at
  WHERE id = NEW.workflow_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER workflow_execution_created
  AFTER INSERT ON workflow_executions
  FOR EACH ROW
  EXECUTE FUNCTION increment_workflow_execution_count();

-- Function to clean up old active viewers (older than 5 minutes)
CREATE OR REPLACE FUNCTION cleanup_inactive_viewers()
RETURNS void AS $$
BEGIN
  DELETE FROM active_viewers
  WHERE last_seen_at < NOW() - INTERVAL '5 minutes';
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- Migration Complete
-- =============================================================================

COMMENT ON TABLE deliverable_reviews IS 'Client approval workflow - reviews and feedback on deliverables';
COMMENT ON TABLE deliverable_revisions IS 'Version history for deliverables';
COMMENT ON TABLE content_calendar_entries IS 'Content scheduling and calendar management';
COMMENT ON TABLE brand_kits IS 'Brand guidelines and settings per account';
COMMENT ON TABLE brand_assets IS 'Brand assets (logos, intros, music, etc.)';
COMMENT ON TABLE scheduled_posts IS 'Social media post scheduling';
COMMENT ON TABLE ai_processing_jobs IS 'AI enhancement jobs (captions, thumbnails, clips)';
COMMENT ON TABLE social_post_analytics IS 'Social media performance metrics';
COMMENT ON TABLE video_templates IS 'Reusable video templates';
COMMENT ON TABLE template_parameters IS 'Customizable parameters for templates';
COMMENT ON TABLE template_ratings IS 'User ratings and reviews for templates';
COMMENT ON TABLE video_comments IS 'Timestamped comments on video deliverables';
COMMENT ON TABLE active_viewers IS 'Real-time tracking of who is viewing videos';
COMMENT ON TABLE automation_workflows IS 'Automated workflow definitions';
COMMENT ON TABLE workflow_executions IS 'Execution history for workflows';
