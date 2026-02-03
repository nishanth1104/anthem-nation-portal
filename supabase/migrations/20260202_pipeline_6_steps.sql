-- Migration: Pipeline 6 Steps
-- Purpose: Revise pipeline from 5 steps to 6 steps with Client Submission + Editor Ingestion
-- 
-- New Flow:
-- 1. Client Submission (Client) - Media Hub or Drive link - CLIENT PORTAL
-- 2. Editor Ingestion (Editor) - Drive link/upload + confirmation checklist - EDITOR PORTAL
-- 3. Editing (Editor) - Clips selected, captions, draft uploaded
-- 4. Quality Control (QA) - video_library_qc
-- 5. Delivery (Ops) - Final export, client notification
-- 6. Distribution (Client) - Scheduled, posted, analytics

BEGIN;

-- Update the form_type constraint to include new types
ALTER TABLE public.protocol_definitions 
DROP CONSTRAINT IF EXISTS protocol_definitions_form_type_check;

ALTER TABLE public.protocol_definitions 
ADD CONSTRAINT protocol_definitions_form_type_check 
CHECK (form_type IN (
    'checklist', 
    'video_input', 
    'link_input', 
    'video_preview', 
    'video_library_qc',
    'client_submission',
    'ingestion_portal'
));

-- Clear existing protocol definitions and insert new 6-step flow
DELETE FROM public.protocol_definitions;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(1, 'Client Submission', 'Client', 'client_submission', '{
    "modes": ["media_hub", "drive_link"],
    "label": "Submit your source content",
    "mediaHubLabel": "Upload to Media Hub",
    "driveLinkLabel": "Paste Google Drive link",
    "driveLinkPlaceholder": "https://drive.google.com/..."
}'::JSONB, 1),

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
}'::JSONB, 2),

(3, 'Editing', 'Editor', 'checklist', '{
    "items": [
        "Clips Selected",
        "Captions Applied", 
        "Draft Uploaded to Drive"
    ]
}'::JSONB, 3),

(4, 'Quality Control', 'QA', 'video_library_qc', '{
    "title": "Review Deliverables",
    "description": "Approve or request changes for each clip"
}'::JSONB, 4),

(5, 'Delivery', 'Ops', 'checklist', '{
    "items": [
        "Final Export Complete",
        "Client Notification Sent",
        "Drive Link Delivered"
    ]
}'::JSONB, 5),

(6, 'Distribution', 'Client', 'checklist', '{
    "items": [
        "Content Scheduled",
        "Content Posted",
        "Analytics Reviewed"
    ]
}'::JSONB, 6);

-- Update any existing projects that have pipeline_step > 5 (shouldn't exist, but safety)
-- Projects at step 1 (old Ingestion) now need manual review
-- For existing projects, we'll shift their steps:
-- Old step 1 (Ingestion) -> New step 2 (Editor Ingestion) if editor was doing it
-- Old step 2 (Editing) -> New step 3
-- Old step 3 (QC) -> New step 4
-- Old step 4 (Delivery) -> New step 5
-- Old step 5 (Distribution) -> New step 6

-- For active projects, increment their step by 1 to account for new Step 1
-- Projects at step 1 stay at step 2 (editor ingestion)
UPDATE public.projects 
SET pipeline_step = CASE 
    WHEN pipeline_step = 1 THEN 2  -- Ingestion -> Editor Ingestion
    WHEN pipeline_step = 2 THEN 3  -- Editing -> Editing
    WHEN pipeline_step = 3 THEN 4  -- QC -> QC
    WHEN pipeline_step = 4 THEN 5  -- Delivery -> Delivery
    WHEN pipeline_step = 5 THEN 6  -- Distribution -> Distribution
    ELSE pipeline_step
END
WHERE pipeline_step IS NOT NULL AND pipeline_step >= 1;

-- Update existing protocol_requirement_responses to new step IDs
UPDATE public.protocol_requirement_responses
SET step_id = CASE
    WHEN step_id = 1 THEN 2
    WHEN step_id = 2 THEN 3
    WHEN step_id = 3 THEN 4
    WHEN step_id = 4 THEN 5
    WHEN step_id = 5 THEN 6
    ELSE step_id
END
WHERE step_id >= 1 AND step_id <= 5;

COMMIT;

NOTIFY pgrst, 'reload config';
