-- Post-Migration Verification SQL
-- Run these queries after applying migrations to verify everything is correct

-- ============================================================================
-- 1. Verify new columns were added to profiles table
-- ============================================================================
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN (
  'display_name', 'company_name', 'timezone', 'role',
  'brand_voice', 'hook_style_default', 'caption_style_default', 'cta_default',
  'ingestion_method', 'default_drive_folder', 'deliverables_location',
  'email_on_delivery', 'email_on_invoice', 'require_overage_approval',
  'seo_short_form_default', 'seo_long_form_default', 'distribution_default'
)
ORDER BY column_name;

-- ============================================================================
-- 2. Verify new tables were created
-- ============================================================================
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_name IN ('subscriptions', 'platform_connections', 'posting_preferences')
ORDER BY table_name;

-- ============================================================================
-- 3. Check RLS is enabled on new tables
-- ============================================================================
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('subscriptions', 'platform_connections', 'posting_preferences', 'profiles')
ORDER BY tablename;

-- ============================================================================
-- 4. List RLS policies for new tables
-- ============================================================================
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as command,
  qual as using_expression,
  with_check as with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('subscriptions', 'platform_connections', 'posting_preferences')
ORDER BY tablename, policyname;

-- ============================================================================
-- 5. Verify indexes were created
-- ============================================================================
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
AND tablename IN ('subscriptions', 'platform_connections', 'posting_preferences')
ORDER BY tablename, indexname;

-- ============================================================================
-- 6. Verify triggers were created
-- ============================================================================
SELECT 
  trigger_schema,
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE trigger_schema = 'public'
AND event_object_table IN ('subscriptions', 'platform_connections', 'posting_preferences')
ORDER BY event_object_table, trigger_name;

-- ============================================================================
-- 7. Check seed data was inserted
-- ============================================================================
SELECT 
  'subscriptions' as table_name,
  COUNT(*) as row_count
FROM subscriptions
UNION ALL
SELECT 
  'platform_connections' as table_name,
  COUNT(*) as row_count
FROM platform_connections
UNION ALL
SELECT 
  'posting_preferences' as table_name,
  COUNT(*) as row_count
FROM posting_preferences;

-- ============================================================================
-- 8. Sample data from new tables (first row from each)
-- ============================================================================
SELECT 'subscriptions' as source, 
  id, profile_id, plan_name, status, included_minutes_weekly, included_clips_weekly
FROM subscriptions 
LIMIT 1;

SELECT 'platform_connections' as source,
  id, profile_id, platform, status, posting_mode
FROM platform_connections 
LIMIT 1;

SELECT 'posting_preferences' as source,
  id, profile_id, cadence, best_posting_days, content_calendar_enabled
FROM posting_preferences 
LIMIT 1;

-- ============================================================================
-- 9. Test profile UPDATE permissions (simulates Save button)
-- ============================================================================
-- This will show if the current user can update their profile
EXPLAIN (FORMAT JSON) 
UPDATE profiles 
SET display_name = 'Test', company_name = 'Test Co' 
WHERE id = auth.uid();

-- ============================================================================
-- 10. Check for any missing foreign key constraints
-- ============================================================================
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name IN ('subscriptions', 'platform_connections', 'posting_preferences')
ORDER BY tc.table_name;
