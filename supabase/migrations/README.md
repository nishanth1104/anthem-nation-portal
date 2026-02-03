# Profile Page Database Migrations

## Overview
These migrations extend the database schema to support the comprehensive Profile page rebuild.

## Migration Files

### 1. `20260129_profile_page_schema.sql`
**Purpose**: Extends `profiles` table and creates supporting tables

**Changes**:
- Extends `profiles` with 20+ new columns for:
  - Identity & workspace settings
  - Brand defaults (voice, hook style, CTA, etc.)
  - Ingestion preferences
  - Notification settings
  - Add-on defaults

- Creates 3 new tables:
  - `subscriptions` - Plan details, allowances, billing
  - `platform_connections` - OAuth connections for TikTok, Instagram, YouTube, X
  - `posting_preferences` - Posting cadence and schedule

- Adds RLS policies for all new tables
- Creates update triggers for `updated_at` timestamps

### 2. `20260129_seed_default_subscriptions.sql`
**Purpose**: Seeds default data for existing users

**Actions**:
- Creates default "Song" plan subscription for all existing profiles
- Creates "not_connected" platform connection records for all 4 platforms
- Creates default posting preferences (3x/week, Mon/Wed/Fri)

## How to Apply Migrations

### Option 1: Supabase CLI (Recommended)
```bash
# If using Supabase CLI
supabase db push

# Or apply specific migration
supabase db push --file supabase/migrations/20260129_profile_page_schema.sql
supabase db push --file supabase/migrations/20260129_seed_default_subscriptions.sql
```

### Option 2: Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy contents of `20260129_profile_page_schema.sql`
4. Run the migration
5. Repeat for `20260129_seed_default_subscriptions.sql`

### Option 3: Direct psql
```bash
psql -h <your-supabase-host> -U postgres -d postgres -f supabase/migrations/20260129_profile_page_schema.sql
psql -h <your-supabase-host> -U postgres -d postgres -f supabase/migrations/20260129_seed_default_subscriptions.sql
```

## Verification

After applying migrations, verify:

```sql
-- Check profiles table has new columns
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('display_name', 'company_name', 'brand_voice');

-- Check new tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_name IN ('subscriptions', 'platform_connections', 'posting_preferences');

-- Check RLS policies
SELECT tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('subscriptions', 'platform_connections', 'posting_preferences');

-- Verify seed data
SELECT COUNT(*) FROM subscriptions;
SELECT COUNT(*) FROM platform_connections;
SELECT COUNT(*) FROM posting_preferences;
```

## Rollback (if needed)

```sql
-- Drop new tables
DROP TABLE IF EXISTS posting_preferences CASCADE;
DROP TABLE IF EXISTS platform_connections CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;

-- Remove columns from profiles (be careful!)
ALTER TABLE profiles 
DROP COLUMN IF EXISTS display_name,
DROP COLUMN IF EXISTS company_name,
DROP COLUMN IF EXISTS timezone,
DROP COLUMN IF EXISTS role,
DROP COLUMN IF EXISTS brand_voice,
DROP COLUMN IF EXISTS hook_style_default,
DROP COLUMN IF EXISTS caption_style_default,
DROP COLUMN IF EXISTS cta_default,
DROP COLUMN IF EXISTS banned_words,
DROP COLUMN IF EXISTS sensitive_topics,
DROP COLUMN IF EXISTS ingestion_method,
DROP COLUMN IF EXISTS default_drive_folder,
DROP COLUMN IF EXISTS deliverables_location,
DROP COLUMN IF EXISTS has_backlog,
DROP COLUMN IF EXISTS backlog_hours_estimate,
DROP COLUMN IF EXISTS naming_convention,
DROP COLUMN IF EXISTS email_on_delivery,
DROP COLUMN IF EXISTS email_on_invoice,
DROP COLUMN IF EXISTS require_overage_approval,
DROP COLUMN IF EXISTS require_distribution_approval,
DROP COLUMN IF EXISTS auto_approve_overage_limit,
DROP COLUMN IF EXISTS seo_short_form_default,
DROP COLUMN IF EXISTS seo_long_form_default,
DROP COLUMN IF EXISTS distribution_default,
DROP COLUMN IF EXISTS rush_default;
```

## Next Steps

After migrations are applied:
1. Update TypeScript types (`src/integrations/supabase/types.ts`)
2. Build Identity Section component
3. Test CRUD operations on new tables
