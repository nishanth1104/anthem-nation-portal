// Type definitions for all new features

// =============================================================================
// Feature 1: Client Approval Workflow
// =============================================================================

export interface DeliverableReview {
  id: string;
  deliverable_id: string;
  reviewer_user_id: string;
  status: 'pending' | 'approved' | 'changes_requested';
  feedback?: string;
  created_at: string;
  reviewed_at?: string;
}

export interface NewDeliverableReview {
  deliverable_id: string;
  reviewer_user_id: string;
  status: 'approved' | 'changes_requested';
  feedback?: string;
}

export interface DeliverableRevision {
  id: string;
  deliverable_id: string;
  version_number: number;
  storage_path: string;
  notes?: string;
  created_at: string;
}

export interface NewDeliverableRevision {
  deliverable_id: string;
  version_number: number;
  storage_path: string;
  notes?: string;
}

// =============================================================================
// Feature 2: Advanced Analytics
// =============================================================================

export interface DateRange {
  start: Date;
  end: Date;
}

export interface EditorStats {
  editor_id: string;
  editor_name: string;
  clips_edited: number;
  average_editing_time_hours: number;
  projects_completed: number;
  quality_score: number;
}

export interface VelocityMetrics {
  total_projects: number;
  in_pipeline: number;
  completed_this_period: number;
  average_days_to_complete: number;
  bottlenecks: Array<{ stage: string; count: number }>;
}

export interface RevenueMetrics {
  mrr: number;
  arr: number;
  churn_rate: number;
  arpu: number;
  new_customers: number;
  churned_customers: number;
}

export interface SLAMetrics {
  on_time_deliveries: number;
  late_deliveries: number;
  average_turnaround_hours: number;
  target_turnaround_hours: number;
  compliance_percentage: number;
}

// =============================================================================
// Feature 3: Content Calendar
// =============================================================================

export interface CalendarEntry {
  id: string;
  account_id: string;
  project_id?: string;
  scheduled_date: string; // ISO date string
  deliverable_id?: string;
  status: 'planned' | 'in_progress' | 'completed' | 'published';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface NewCalendarEntry {
  account_id: string;
  project_id?: string;
  scheduled_date: string;
  deliverable_id?: string;
  status?: 'planned' | 'in_progress' | 'completed' | 'published';
  notes?: string;
}

// =============================================================================
// Feature 4: Brand Kit Management
// =============================================================================

export interface BrandKit {
  id: string;
  account_id: string;
  name: string;
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  font_family?: string;
  font_url?: string;
  style_guide_url?: string;
  template_preferences: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface NewBrandKit {
  account_id: string;
  name: string;
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  font_family?: string;
  font_url?: string;
  style_guide_url?: string;
  template_preferences?: Record<string, unknown>;
  is_active?: boolean;
}

export interface BrandAsset {
  id: string;
  brand_kit_id: string;
  asset_type: 'logo' | 'watermark' | 'intro' | 'outro' | 'music' | 'font' | 'graphic' | 'overlay';
  asset_name: string;
  storage_path: string;
  file_size_bytes?: number;
  duration_seconds?: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface NewBrandAsset {
  brand_kit_id: string;
  asset_type: 'logo' | 'watermark' | 'intro' | 'outro' | 'music' | 'font' | 'graphic' | 'overlay';
  asset_name: string;
  storage_path: string;
  file_size_bytes?: number;
  duration_seconds?: number;
  metadata?: Record<string, unknown>;
}

// =============================================================================
// Feature 5: Social Media Auto-Posting
// =============================================================================

export type SocialPlatform = 'tiktok' | 'instagram' | 'youtube' | 'x' | 'facebook' | 'linkedin';

export interface ScheduledPost {
  id: string;
  deliverable_id: string;
  account_id: string;
  platform: SocialPlatform;
  scheduled_time: string;
  post_caption?: string;
  hashtags: string[];
  status: 'scheduled' | 'publishing' | 'published' | 'failed' | 'cancelled';
  published_url?: string;
  published_at?: string;
  error_message?: string;
  retry_count: number;
  max_retries: number;
  created_at: string;
  updated_at: string;
}

export interface NewScheduledPost {
  deliverable_id: string;
  account_id: string;
  platform: SocialPlatform;
  scheduled_time: string;
  post_caption?: string;
  hashtags?: string[];
  max_retries?: number;
}

// =============================================================================
// Feature 6: AI Video Enhancements
// =============================================================================

export type AIJobType = 'captions' | 'thumbnails' | 'clip_suggestions' | 'scene_detection' | 'transcription';

export interface AIProcessingJob {
  id: string;
  deliverable_id: string;
  job_type: AIJobType;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress_percent: number;
  result_data?: Record<string, unknown>;
  error_message?: string;
  processing_time_seconds?: number;
  created_at: string;
  started_at?: string;
  completed_at?: string;
}

export interface NewAIProcessingJob {
  deliverable_id: string;
  job_type: AIJobType;
}

// =============================================================================
// Feature 7: Performance Tracking
// =============================================================================

export interface SocialPostAnalytics {
  id: string;
  scheduled_post_id: string;
  platform: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  engagement_rate?: number;
  reach: number;
  impressions: number;
  watch_time_minutes: number;
  average_watch_percentage?: number;
  fetched_at: string;
  created_at: string;
}

export interface PerformanceMetrics {
  total_views: number;
  total_engagement: number;
  average_engagement_rate: number;
  top_platform: string;
  total_posts: number;
  growth_rate: number;
}

export interface TopPerformer {
  deliverable_id: string;
  deliverable_title: string;
  platform: string;
  views: number;
  engagement_rate: number;
  published_at: string;
}

// =============================================================================
// Feature 8: Template Library
// =============================================================================

export interface VideoTemplate {
  id: string;
  name: string;
  category?: string;
  description?: string;
  thumbnail_url?: string;
  preview_video_url?: string;
  template_data: Record<string, unknown>;
  is_public: boolean;
  is_premium: boolean;
  created_by?: string;
  usage_count: number;
  average_rating?: number;
  created_at: string;
  updated_at: string;
}

export interface NewVideoTemplate {
  name: string;
  category?: string;
  description?: string;
  thumbnail_url?: string;
  preview_video_url?: string;
  template_data: Record<string, unknown>;
  is_public?: boolean;
  is_premium?: boolean;
  created_by?: string;
}

export type ParameterType = 'text' | 'color' | 'number' | 'boolean' | 'select' | 'image' | 'video';

export interface TemplateParameter {
  id: string;
  template_id: string;
  parameter_name: string;
  parameter_type: ParameterType;
  default_value?: string;
  description?: string;
  options?: Record<string, unknown>;
  min_value?: number;
  max_value?: number;
  is_required: boolean;
  sort_order: number;
}

export interface NewTemplateParameter {
  template_id: string;
  parameter_name: string;
  parameter_type: ParameterType;
  default_value?: string;
  description?: string;
  options?: Record<string, unknown>;
  min_value?: number;
  max_value?: number;
  is_required?: boolean;
  sort_order?: number;
}

export interface TemplateRating {
  id: string;
  template_id: string;
  user_id: string;
  rating: number; // 1-5
  review_text?: string;
  created_at: string;
}

export interface NewTemplateRating {
  template_id: string;
  user_id: string;
  rating: number;
  review_text?: string;
}

// =============================================================================
// Feature 9: Real-time Collaboration
// =============================================================================

export interface VideoComment {
  id: string;
  deliverable_id: string;
  user_id: string;
  timestamp_seconds: number;
  comment_text: string;
  is_resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
  parent_comment_id?: string;
  created_at: string;
  updated_at: string;
  // Populated fields
  user_name?: string;
  user_avatar?: string;
  replies?: VideoComment[];
}

export interface NewVideoComment {
  deliverable_id: string;
  user_id: string;
  timestamp_seconds: number;
  comment_text: string;
  parent_comment_id?: string;
}

export interface ActiveViewer {
  id: string;
  deliverable_id: string;
  user_id: string;
  last_seen_at: string;
  current_timestamp_seconds?: number;
  // Populated fields
  user_name?: string;
  user_avatar?: string;
}

// =============================================================================
// Feature 10: Automated Workflows
// =============================================================================

export interface AutomationWorkflow {
  id: string;
  account_id: string;
  name: string;
  description?: string;
  trigger_type: string;
  trigger_conditions: Record<string, unknown>;
  actions: Array<{
    type: string;
    config: Record<string, unknown>;
  }>;
  is_active: boolean;
  execution_count: number;
  last_executed_at?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface NewAutomationWorkflow {
  account_id: string;
  name: string;
  description?: string;
  trigger_type: string;
  trigger_conditions?: Record<string, unknown>;
  actions: Array<{
    type: string;
    config: Record<string, unknown>;
  }>;
  is_active?: boolean;
  created_by?: string;
}

export interface WorkflowExecution {
  id: string;
  workflow_id: string;
  triggered_by?: string;
  trigger_data?: Record<string, unknown>;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  execution_log: Array<{
    timestamp: string;
    action: string;
    status: string;
    message?: string;
  }>;
  error_message?: string;
  started_at: string;
  completed_at?: string;
}

export interface NewWorkflowExecution {
  workflow_id: string;
  triggered_by?: string;
  trigger_data?: Record<string, unknown>;
}
