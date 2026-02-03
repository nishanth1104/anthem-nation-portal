-- Seed Default Subscriptions
-- Creates default subscription records for existing users

-- ============================================================================
-- 1. Create default subscriptions for existing profiles without one
-- ============================================================================

INSERT INTO subscriptions (
  profile_id,
  plan_name,
  status,
  renewal_date,
  included_minutes_weekly,
  included_clips_weekly,
  has_priority_lane,
  overage_rules
)
SELECT 
  p.id,
  'song' AS plan_name,
  'active' AS status,
  CURRENT_DATE + INTERVAL '30 days' AS renewal_date,
  30 AS included_minutes_weekly,
  10 AS included_clips_weekly,
  false AS has_priority_lane,
  '{"31-60": 2.00, "61-120": 1.50, "121+": 1.00}'::jsonb AS overage_rules
FROM profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM subscriptions s WHERE s.profile_id = p.id
);

-- ============================================================================
-- 2. Create default platform connections for existing profiles
-- ============================================================================

-- Insert default platform connections (not_connected status)
INSERT INTO platform_connections (profile_id, platform, status)
SELECT p.id, platform, 'not_connected'
FROM profiles p
CROSS JOIN (
  VALUES ('tiktok'), ('instagram'), ('youtube_shorts'), ('x')
) AS platforms(platform)
WHERE NOT EXISTS (
  SELECT 1 
  FROM platform_connections pc 
  WHERE pc.profile_id = p.id AND pc.platform = platforms.platform
);

-- ============================================================================
-- 3. Create default posting preferences for existing profiles
-- ============================================================================

INSERT INTO posting_preferences (
  profile_id,
  cadence,
  best_posting_days,
  content_calendar_enabled
)
SELECT 
  p.id,
  '3x_week' AS cadence,
  ARRAY['monday', 'wednesday', 'friday'] AS best_posting_days,
  false AS content_calendar_enabled
FROM profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM posting_preferences pp WHERE pp.profile_id = p.id
);
