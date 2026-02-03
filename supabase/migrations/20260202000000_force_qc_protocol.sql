-- Migration: Force QC Protocol Update
-- Created: 2026-02-02
-- Purpose: Force Step 3 (Quality Control) to use the new 'video_library_qc' form type.

BEGIN;

-- Ensure protocol_definitions table exists (it should)
CREATE TABLE IF NOT EXISTS public.protocol_definitions (
    step_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    owner TEXT NOT NULL,
    form_type TEXT NOT NULL,
    form_config JSONB NOT NULL DEFAULT '{}'::JSONB,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- Init or Update Step 3
INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order)
VALUES (
    3, 
    'Quality Control', 
    'QA', 
    'video_library_qc', 
    '{"title":"Review clips","description":"Approve or request changes for each deliverable"}'::JSONB, 
    3
)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type, -- This is the key change
    form_config = EXCLUDED.form_config;

-- Force schema reload
NOTIFY pgrst, 'reload config';

COMMIT;
