-- Profile Page Schema Migration
-- Extends profiles table and creates supporting tables for comprehensive profile management

-- ============================================================================
-- 1. Extend profiles table with new columns
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'America/New_York',
  ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'client' CHECK (role IN ('client', 'admin'));

ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS brand_voice TEXT CHECK (brand_voice IN ('educational', 'inspirational', 'direct', 'story', 'mixed')),
  ADD COLUMN IF NOT EXISTS hook_style_default TEXT CHECK (hook_style_default IN ('educational', 'story', 'opinion', 'promo', 'mixed')),
  ADD COLUMN IF NOT EXISTS caption_style_default TEXT CHECK (caption_style_default IN ('clean', 'subtitles_hook', 'subtitles_emojis')),
  ADD COLUMN IF NOT EXISTS cta_default TEXT CHECK (cta_default IN ('book_call', 'donate', 'subscribe', 'buy', 'attend', 'follow')),
  ADD COLUMN IF NOT EXISTS banned_words TEXT[],
  ADD COLUMN IF NOT EXISTS sensitive_topics TEXT[];

ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS ingestion_method TEXT DEFAULT 'google_drive' CHECK (ingestion_method IN ('google_drive', 'upload')),
  ADD COLUMN IF NOT EXISTS default_drive_folder TEXT,
  ADD COLUMN IF NOT EXISTS deliverables_location TEXT DEFAULT 'same_folder' CHECK (deliverables_location IN ('same_folder', 'new_subfolder')),
  ADD COLUMN IF NOT EXISTS has_backlog BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS backlog_hours_estimate INTEGER,
  ADD COLUMN IF NOT EXISTS naming_convention TEXT DEFAULT 'brand_project_date' CHECK (naming_convention IN ('brand_project_date', 'platform_title_date'));

ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS email_on_delivery BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS email_on_invoice BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS require_overage_approval BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS require_distribution_approval BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS auto_approve_overage_limit DECIMAL(10,2) DEFAULT 0;

ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS seo_short_form_default BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS seo_long_form_default BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS distribution_default TEXT DEFAULT 'self' CHECK (distribution_default IN ('self', 'managed')),
  ADD COLUMN IF NOT EXISTS rush_default BOOLEAN DEFAULT false;

-- ============================================================================
-- 2. Create subscriptions table
-- ============================================================================

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  plan_name TEXT NOT NULL CHECK (plan_name IN ('song', 'tune', 'anthem')),
  status TEXT NOT NULL CHECK (status IN ('active', 'past_due', 'canceled')),
  renewal_date DATE,
  
  -- Allowances
  included_minutes_weekly INTEGER NOT NULL,
  included_clips_weekly INTEGER NOT NULL,
  has_priority_lane BOOLEAN DEFAULT false,
  
  -- Overage rules (stored as JSONB for flexibility)
  overage_rules JSONB DEFAULT '{"31-60": 2.00, "61-120": 1.50, "121+": 1.00}'::jsonb,
  
  -- Billing
  helcim_customer_id TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(profile_id)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_profile ON subscriptions(profile_id);

-- ============================================================================
-- 3. Create platform_connections table
-- ============================================================================

CREATE TABLE IF NOT EXISTS platform_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('tiktok', 'instagram', 'youtube_shorts', 'x')),
  status TEXT NOT NULL CHECK (status IN ('connected', 'pending', 'not_connected')),
  handle TEXT,
  posting_mode TEXT DEFAULT 'self' CHECK (posting_mode IN ('self', 'managed')),
  oauth_token TEXT, -- Should be encrypted in production
  oauth_refresh_token TEXT, -- Should be encrypted in production
  token_expires_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(profile_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_platform_connections_profile ON platform_connections(profile_id);

-- ============================================================================
-- 4. Create posting_preferences table
-- ============================================================================

CREATE TABLE IF NOT EXISTS posting_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  cadence TEXT DEFAULT '3x_week' CHECK (cadence IN ('3x_week', '5x_week', 'daily')),
  best_posting_days TEXT[] DEFAULT ARRAY['monday', 'wednesday', 'friday'],
  content_calendar_enabled BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posting_preferences_profile ON posting_preferences(profile_id);

-- ============================================================================
-- 5. Row Level Security (RLS) Policies
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE posting_preferences ENABLE ROW LEVEL SECURITY;

-- Subscriptions policies
CREATE POLICY "Users can view their own subscription"
  ON subscriptions FOR SELECT
  USING (auth.uid() = profile_id);

CREATE POLICY "Users can update their own subscription"
  ON subscriptions FOR UPDATE
  USING (auth.uid() = profile_id);

-- Platform connections policies
CREATE POLICY "Users can view their own platform connections"
  ON platform_connections FOR SELECT
  USING (auth.uid() = profile_id);

CREATE POLICY "Users can insert their own platform connections"
  ON platform_connections FOR INSERT
  WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "Users can update their own platform connections"
  ON platform_connections FOR UPDATE
  USING (auth.uid() = profile_id);

CREATE POLICY "Users can delete their own platform connections"
  ON platform_connections FOR DELETE
  USING (auth.uid() = profile_id);

-- Posting preferences policies
CREATE POLICY "Users can view their own posting preferences"
  ON posting_preferences FOR SELECT
  USING (auth.uid() = profile_id);

CREATE POLICY "Users can insert their own posting preferences"
  ON posting_preferences FOR INSERT
  WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "Users can update their own posting preferences"
  ON posting_preferences FOR UPDATE
  USING (auth.uid() = profile_id);

-- ============================================================================
-- 6. Update trigger for updated_at timestamps
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_platform_connections_updated_at
  BEFORE UPDATE ON platform_connections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posting_preferences_updated_at
  BEFORE UPDATE ON posting_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
