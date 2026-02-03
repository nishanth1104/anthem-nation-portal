-- Migration: Enhanced Project Modal Fields
-- Description: Adds fields to replace 90% of client calls with structured intake
-- Date: 2026-02-02

-- ============================================
-- 1. CREATE ENUM TYPES
-- ============================================

-- Turnaround SLA options
DO $$ BEGIN
    CREATE TYPE turnaround_sla AS ENUM (
        'same_day',
        '24_48h',
        '3_5_days',
        'custom'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Delivery Format (aspect ratio / export type)
DO $$ BEGIN
    CREATE TYPE delivery_format AS ENUM (
        'vertical_9_16',
        'square_1_1',
        'landscape_16_9',
        'multi_format',
        'platform_native'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Primary Outcome (enhanced goals for auto-fill)
DO $$ BEGIN
    CREATE TYPE primary_outcome AS ENUM (
        'growth',
        'conversion',
        'retention',
        'authority',
        'announcement',
        'monetization'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Creative Control Level
DO $$ BEGIN
    CREATE TYPE creative_control_level AS ENUM (
        'brand_strict',
        'balanced',
        'creative_freedom',
        'experimental'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Communication Preference
DO $$ BEGIN
    CREATE TYPE communication_preference AS ENUM (
        'no_comm_unless_blocked',
        'platform_comments',
        'slack_discord',
        'email_summary'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- ============================================
-- 2. ADD COLUMNS TO PROJECTS TABLE
-- ============================================

-- Turnaround SLA
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS turnaround_sla turnaround_sla DEFAULT '3_5_days';

-- Custom turnaround date (for enterprise custom option)
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS turnaround_custom_date DATE;

-- Delivery format
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS delivery_format delivery_format;

-- Auto-adapt formats toggle (default ON)
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS auto_adapt_formats BOOLEAN DEFAULT true;

-- Primary outcome for auto-optimization
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS primary_outcome primary_outcome;

-- Creative control level
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS creative_control creative_control_level DEFAULT 'balanced';

-- References (JSONB array of reference objects)
-- Structure: [{ type: 'visual_style'|'pacing'|'energy'|'do_not_do', url: string, notes: string }]
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS references JSONB DEFAULT '[]'::jsonb;

-- Included revisions (0, 1, or 2)
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS included_revisions SMALLINT DEFAULT 1 
CHECK (included_revisions >= 0 AND included_revisions <= 2);

-- Extra revision cost per revision
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS extra_revision_cost NUMERIC(10,2) DEFAULT 15.00;

-- Communication preference
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS communication_preference communication_preference DEFAULT 'no_comm_unless_blocked';

-- Request kickoff call flag
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS request_kickoff_call BOOLEAN DEFAULT false;

-- Kickoff call fee (if requested)
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS kickoff_call_fee NUMERIC(10,2);

-- ============================================
-- 3. ADD INDEXES FOR COMMON QUERIES
-- ============================================

-- Index on turnaround_sla for filtering rush/priority projects
CREATE INDEX IF NOT EXISTS idx_projects_turnaround_sla 
ON projects(turnaround_sla) 
WHERE turnaround_sla IN ('same_day', '24_48h');

-- Index on primary_outcome for analytics
CREATE INDEX IF NOT EXISTS idx_projects_primary_outcome 
ON projects(primary_outcome);

-- Index on creative_control for editor assignment matching
CREATE INDEX IF NOT EXISTS idx_projects_creative_control 
ON projects(creative_control);

-- Index on communication_preference for notification routing
CREATE INDEX IF NOT EXISTS idx_projects_communication_preference 
ON projects(communication_preference);

-- ============================================
-- 4. ADD COMMENTS FOR DOCUMENTATION
-- ============================================

COMMENT ON COLUMN projects.turnaround_sla IS 'Selected turnaround SLA: same_day (premium), 24_48h (rush), 3_5_days (default), custom (enterprise)';
COMMENT ON COLUMN projects.turnaround_custom_date IS 'Custom delivery date when turnaround_sla = custom';
COMMENT ON COLUMN projects.delivery_format IS 'Primary delivery format (aspect ratio). NULL if auto_adapt_formats is true';
COMMENT ON COLUMN projects.auto_adapt_formats IS 'When true, auto-exports all format sizes (9:16, 1:1, 16:9)';
COMMENT ON COLUMN projects.primary_outcome IS 'Client goal that drives auto-optimization (length, hooks, CTAs)';
COMMENT ON COLUMN projects.creative_control IS 'Editor latitude: brand_strict → balanced → creative_freedom → experimental';
COMMENT ON COLUMN projects.references IS 'JSONB array of reference links with type (visual_style, pacing, energy, do_not_do) and optional notes (200 char max)';
COMMENT ON COLUMN projects.included_revisions IS 'Number of revisions included in project (0, 1, or 2)';
COMMENT ON COLUMN projects.extra_revision_cost IS 'Cost per additional revision beyond included amount';
COMMENT ON COLUMN projects.communication_preference IS 'Client communication style: no_comm_unless_blocked (default), platform_comments, slack_discord (enterprise), email_summary';
COMMENT ON COLUMN projects.request_kickoff_call IS 'Whether client requested a kickoff call (adds fee and delays start)';
COMMENT ON COLUMN projects.kickoff_call_fee IS 'Fee charged for kickoff call if requested';

-- ============================================
-- 5. CREATE VIEW FOR PROJECT BRIEF GENERATION
-- ============================================

CREATE OR REPLACE VIEW project_briefs AS
SELECT 
    p.id,
    p.name,
    p.account_id,
    p.est_minutes_per_week,
    p.turnaround_sla,
    p.turnaround_custom_date,
    CASE 
        WHEN p.turnaround_sla = 'same_day' THEN 'Same-Day'
        WHEN p.turnaround_sla = '24_48h' THEN '24-48 Hours'
        WHEN p.turnaround_sla = '3_5_days' THEN '3-5 Business Days'
        WHEN p.turnaround_sla = 'custom' THEN 'Custom: ' || p.turnaround_custom_date::text
        ELSE '3-5 Business Days'
    END AS turnaround_display,
    CASE 
        WHEN p.auto_adapt_formats THEN 'All formats (auto-adapted)'
        WHEN p.delivery_format = 'vertical_9_16' THEN 'Vertical (9:16)'
        WHEN p.delivery_format = 'square_1_1' THEN 'Square (1:1)'
        WHEN p.delivery_format = 'landscape_16_9' THEN 'Landscape (16:9)'
        WHEN p.delivery_format = 'multi_format' THEN 'Multi-Format Pack'
        WHEN p.delivery_format = 'platform_native' THEN 'Platform-Native'
        ELSE 'TBD'
    END AS format_display,
    p.auto_adapt_formats,
    p.primary_outcome,
    CASE 
        WHEN p.primary_outcome = 'growth' THEN 'Growth'
        WHEN p.primary_outcome = 'conversion' THEN 'Conversion'
        WHEN p.primary_outcome = 'retention' THEN 'Retention'
        WHEN p.primary_outcome = 'authority' THEN 'Authority'
        WHEN p.primary_outcome = 'announcement' THEN 'Announcement'
        WHEN p.primary_outcome = 'monetization' THEN 'Monetization'
        ELSE 'TBD'
    END AS outcome_display,
    p.creative_control,
    CASE 
        WHEN p.creative_control = 'brand_strict' THEN 'Follow Brand Strictly'
        WHEN p.creative_control = 'balanced' THEN 'Balanced'
        WHEN p.creative_control = 'creative_freedom' THEN 'Creative Freedom'
        WHEN p.creative_control = 'experimental' THEN 'Experimental / Viral-First'
        ELSE 'Balanced'
    END AS creative_control_display,
    p.included_revisions,
    p.extra_revision_cost,
    p.communication_preference,
    CASE 
        WHEN p.communication_preference = 'no_comm_unless_blocked' THEN 'No Communication Unless Blocked'
        WHEN p.communication_preference = 'platform_comments' THEN 'Platform Comments Only'
        WHEN p.communication_preference = 'slack_discord' THEN 'Slack/Discord'
        WHEN p.communication_preference = 'email_summary' THEN 'Email Summary Only'
        ELSE 'No Communication Unless Blocked'
    END AS communication_display,
    p.request_kickoff_call,
    p.kickoff_call_fee,
    p.references,
    jsonb_array_length(COALESCE(p.references, '[]'::jsonb)) AS reference_count,
    p.created_at
FROM projects p;

-- Grant access to the view
GRANT SELECT ON project_briefs TO authenticated;

-- ============================================
-- 6. FUNCTION: Calculate estimated delivery date
-- ============================================

CREATE OR REPLACE FUNCTION calculate_estimated_delivery(
    p_turnaround_sla turnaround_sla,
    p_turnaround_custom_date DATE DEFAULT NULL,
    p_request_kickoff_call BOOLEAN DEFAULT false,
    p_created_at TIMESTAMPTZ DEFAULT NOW()
)
RETURNS DATE
LANGUAGE plpgsql
AS $$
DECLARE
    base_days INT;
    kickoff_delay INT := 0;
BEGIN
    -- Base delay based on SLA
    CASE p_turnaround_sla
        WHEN 'same_day' THEN base_days := 0;
        WHEN '24_48h' THEN base_days := 2;
        WHEN '3_5_days' THEN base_days := 5;
        WHEN 'custom' THEN 
            IF p_turnaround_custom_date IS NOT NULL THEN
                RETURN p_turnaround_custom_date;
            ELSE
                base_days := 5;
            END IF;
        ELSE base_days := 5;
    END CASE;
    
    -- Add kickoff call delay
    IF p_request_kickoff_call THEN
        kickoff_delay := 1;
    END IF;
    
    RETURN (p_created_at + (base_days + kickoff_delay || ' days')::INTERVAL)::DATE;
END;
$$;

-- ============================================
-- 7. FUNCTION: Get price modifier for turnaround
-- ============================================

CREATE OR REPLACE FUNCTION get_turnaround_price_modifier(
    p_turnaround_sla turnaround_sla
)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
BEGIN
    CASE p_turnaround_sla
        WHEN 'same_day' THEN RETURN 2.0;
        WHEN '24_48h' THEN RETURN 1.5;
        WHEN '3_5_days' THEN RETURN 1.0;
        WHEN 'custom' THEN RETURN 1.0;
        ELSE RETURN 1.0;
    END CASE;
END;
$$;

-- ============================================
-- 8. TRIGGER: Validate references JSON structure
-- ============================================

CREATE OR REPLACE FUNCTION validate_project_references()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    ref_item JSONB;
    valid_types TEXT[] := ARRAY['visual_style', 'pacing', 'energy', 'do_not_do'];
BEGIN
    -- Skip if references is null or empty
    IF NEW.references IS NULL OR jsonb_array_length(NEW.references) = 0 THEN
        RETURN NEW;
    END IF;
    
    -- Validate each reference item
    FOR ref_item IN SELECT * FROM jsonb_array_elements(NEW.references)
    LOOP
        -- Check required 'type' field
        IF NOT (ref_item ? 'type') THEN
            RAISE EXCEPTION 'Reference item missing required "type" field';
        END IF;
        
        -- Check type is valid
        IF NOT (ref_item->>'type' = ANY(valid_types)) THEN
            RAISE EXCEPTION 'Invalid reference type: %. Must be one of: %', 
                ref_item->>'type', array_to_string(valid_types, ', ');
        END IF;
        
        -- Truncate notes to 200 chars if present
        IF ref_item ? 'notes' AND length(ref_item->>'notes') > 200 THEN
            NEW.references := jsonb_set(
                NEW.references,
                ARRAY[(SELECT ordinality - 1 FROM jsonb_array_elements(NEW.references) WITH ORDINALITY WHERE value = ref_item)::text, 'notes'],
                to_jsonb(left(ref_item->>'notes', 200))
            );
        END IF;
    END LOOP;
    
    RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS trg_validate_project_references ON projects;
CREATE TRIGGER trg_validate_project_references
    BEFORE INSERT OR UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION validate_project_references();

-- ============================================
-- 9. RLS POLICIES (if not already covered)
-- ============================================

-- The new columns inherit existing RLS policies on the projects table
-- No additional policies needed as they're part of the same row

-- ============================================
-- 10. SEED DEFAULT VALUES FOR EXISTING PROJECTS
-- ============================================

-- Update existing projects with sensible defaults
UPDATE projects
SET 
    turnaround_sla = COALESCE(turnaround_sla, '3_5_days'),
    auto_adapt_formats = COALESCE(auto_adapt_formats, true),
    creative_control = COALESCE(creative_control, 'balanced'),
    included_revisions = COALESCE(included_revisions, 1),
    extra_revision_cost = COALESCE(extra_revision_cost, 15.00),
    communication_preference = COALESCE(communication_preference, 'no_comm_unless_blocked'),
    request_kickoff_call = COALESCE(request_kickoff_call, false),
    references = COALESCE(references, '[]'::jsonb)
WHERE turnaround_sla IS NULL 
   OR auto_adapt_formats IS NULL 
   OR creative_control IS NULL;
