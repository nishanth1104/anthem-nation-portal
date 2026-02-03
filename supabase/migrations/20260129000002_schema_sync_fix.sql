-- SCHEMA SYNC MIGRATION (v2 - Robust)
-- Use this script in the Supabase SQL Editor.
-- This version uses DO blocks for all conditional logic to ensure compatibility.

DO $$ 
BEGIN
    -- 1. Extend profiles table with Identity & Workspace columns
    BEGIN
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS company_name TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'America/New_York';
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'client';
    EXCEPTION WHEN duplicate_column THEN 
        RAISE NOTICE 'Some Identity columns already exist, skipping.';
    END;

    -- 2. Extend profiles table with Brand Defaults
    BEGIN
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS brand_voice TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS hook_style_default TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS caption_style_default TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS cta_default TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS banned_words TEXT[];
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS sensitive_topics TEXT[];
    EXCEPTION WHEN duplicate_column THEN 
        RAISE NOTICE 'Some Brand columns already exist, skipping.';
    END;

    -- 3. Extend profiles table with Ingestion & Deliverables
    BEGIN
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ingestion_method TEXT DEFAULT 'google_drive';
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS default_drive_folder TEXT;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS deliverables_location TEXT DEFAULT 'same_folder';
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS has_backlog BOOLEAN DEFAULT false;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS backlog_hours_estimate INTEGER;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS naming_convention TEXT DEFAULT 'brand_project_date';
    EXCEPTION WHEN duplicate_column THEN 
        RAISE NOTICE 'Some Ingestion columns already exist, skipping.';
    END;

    -- 4. Extend profiles table with Notifications & Add-ons
    BEGIN
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_on_delivery BOOLEAN DEFAULT true;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_on_invoice BOOLEAN DEFAULT true;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS require_overage_approval BOOLEAN DEFAULT true;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS require_distribution_approval BOOLEAN DEFAULT true;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS auto_approve_overage_limit DECIMAL(10,2) DEFAULT 0;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS seo_short_form_default BOOLEAN DEFAULT false;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS seo_long_form_default BOOLEAN DEFAULT false;
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS distribution_default TEXT DEFAULT 'self';
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS rush_default BOOLEAN DEFAULT false;
    EXCEPTION WHEN duplicate_column THEN 
        RAISE NOTICE 'Some Notification/Add-on columns already exist, skipping.';
    END;

    -- 5. Adapt platform_connections table
    -- If it uses account_id, we add profile_id and sync data
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'platform_connections' AND column_name = 'account_id') THEN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'platform_connections' AND column_name = 'profile_id') THEN
            ALTER TABLE platform_connections ADD COLUMN profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE;
            UPDATE platform_connections SET profile_id = account_id WHERE profile_id IS NULL;
        END IF;
    END IF;

END $$;

-- 6. Create Supporting Tables (using IF NOT EXISTS which is top-level safe)
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  plan_name TEXT NOT NULL CHECK (plan_name IN ('song', 'tune', 'anthem')),
  status TEXT NOT NULL CHECK (status IN ('active', 'past_due', 'canceled')),
  renewal_date DATE,
  included_minutes_weekly INTEGER NOT NULL,
  included_clips_weekly INTEGER NOT NULL,
  has_priority_lane BOOLEAN DEFAULT false,
  overage_rules JSONB DEFAULT '{"31-60": 2.00, "61-120": 1.50, "121+": 1.00}'::jsonb,
  helcim_customer_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS posting_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  cadence TEXT DEFAULT '3x_week' CHECK (cadence IN ('3x_week', '5x_week', 'daily')),
  best_posting_days TEXT[] DEFAULT ARRAY['monday', 'wednesday', 'friday'],
  content_calendar_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Apply RLS and Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE posting_preferences ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
    CREATE POLICY "Users can view their own profile" ON profiles FOR SELECT USING (auth.uid() = id);

    DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
    CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
EXCEPTION WHEN others THEN 
    RAISE NOTICE 'Policies setup encountered an issue';
END $$;
