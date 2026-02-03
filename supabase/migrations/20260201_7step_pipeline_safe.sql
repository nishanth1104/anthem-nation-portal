-- Migration: Expand to 7-Step Pipeline (Safe Upsert)
-- Purpose: Add QC Submission (Step 4) AND Quality Control (Step 5)
-- Uses INSERT ... ON CONFLICT to avoid FK violations
-- 
-- New Flow:
-- 1. Client Submission (Client) - client_submission
-- 2. Editor Ingestion (Editor) - ingestion_portal
-- 3. Editing (Editor) - checklist
-- 4. QC Submission (Editor) - output_portal  ← Editor submits finished content
-- 5. Quality Control (QA) - video_library_qc ← QA reviews submitted content
-- 6. Delivery (Ops) - checklist
-- 7. Distribution (Client) - checklist

BEGIN;

-- STEP 1: Remap existing data BEFORE changing definitions
-- Shift projects at steps 5-6 to 6-7 (work backwards to avoid conflicts)
UPDATE public.projects 
SET pipeline_step = 7
WHERE pipeline_step = 6;

UPDATE public.projects 
SET pipeline_step = 6
WHERE pipeline_step = 5;

-- Shift protocol_requirement_responses similarly (backwards)
UPDATE public.protocol_requirement_responses
SET step_id = 7
WHERE step_id = 6;

UPDATE public.protocol_requirement_responses
SET step_id = 6
WHERE step_id = 5;

-- STEP 2: Upsert all 7 protocol definitions
-- This updates existing rows and inserts new ones

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(1, 'Client Submission', 'Client', 'client_submission', '{
    "modes": ["media_hub", "drive_link"],
    "label": "Submit your source content",
    "mediaHubLabel": "Upload to Media Hub",
    "driveLinkLabel": "Paste Google Drive link",
    "driveLinkPlaceholder": "https://drive.google.com/..."
}'::JSONB, 1)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type,
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(2, 'Editor Ingestion', 'Editor', 'ingestion_portal', '{
    "linkLabel": "Working folder Drive link",
    "linkPlaceholder": "Paste your working folder URL",
    "uploadLabel": "Upload organized assets",
    "uploadDescription": "Drag and drop files or click to browse",
    "checklist": [
        "Assets received and verified",
        "Files organized in working folder",
        "Ready to begin editing"
    ]
}'::JSONB, 2)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type,
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(3, 'Editing', 'Editor', 'checklist', '{
    "items": [
        "Clips Selected",
        "Captions Applied", 
        "Draft Uploaded to Drive"
    ]
}'::JSONB, 3)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type,
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(4, 'QC Submission', 'Editor', 'output_portal', '{
    "linkLabel": "Finished content Drive link",
    "linkPlaceholder": "https://drive.google.com/...",
    "uploadLabel": "Upload finished deliverables",
    "uploadDescription": "Drag and drop your final clips or click to browse",
    "checklist": [
        "All clips exported and reviewed",
        "Thumbnails/covers attached",
        "Files properly named",
        "Ready for QC review"
    ]
}'::JSONB, 4)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type,
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(5, 'Quality Control', 'QA', 'video_library_qc', '{
    "title": "Review Deliverables",
    "description": "Approve or request changes for each clip"
}'::JSONB, 5)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type,
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(6, 'Delivery', 'Ops', 'checklist', '{
    "items": [
        "Final Export Complete",
        "Client Notification Sent",
        "Drive Link Delivered"
    ]
}'::JSONB, 6)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type,
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(7, 'Distribution', 'Client', 'checklist', '{
    "items": [
        "Content Scheduled",
        "Content Posted",
        "Analytics Reviewed"
    ]
}'::JSONB, 7)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type,
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

COMMIT;

NOTIFY pgrst, 'reload config';
