-- Migration: Ensure All Protocols Exist
-- Purpose: Re-insert/Upsert all 5 protocol steps to ensure the full pipeline is defined.

BEGIN;

INSERT INTO public.protocol_definitions (step_id, name, owner, form_type, form_config, sort_order) VALUES
(1, 'Ingestion', 'Ops', 'link_input', '{"label":"Source / Drive link","placeholder":"Paste Google Drive or source URL","required":true}'::JSONB, 1),
(2, 'Editing', 'Editor', 'checklist', '{"items":["Clips Selected","Captions Applied","Draft Uploaded"]}'::JSONB, 2),
(3, 'Quality Control', 'QA', 'video_library_qc', '{"title":"Review clips","description":"Approve or request changes for each deliverable"}'::JSONB, 3),
(4, 'Delivery', 'Ops', 'checklist', '{"items":["Final Export","Client Notification","Drive Link Sent"]}'::JSONB, 4),
(5, 'Distribution', 'Client', 'checklist', '{"items":["Scheduled","Posted","Analytics Reviewed"]}'::JSONB, 5)
ON CONFLICT (step_id) DO UPDATE SET
    name = EXCLUDED.name,
    owner = EXCLUDED.owner,
    form_type = EXCLUDED.form_type, 
    form_config = EXCLUDED.form_config,
    sort_order = EXCLUDED.sort_order;

NOTIFY pgrst, 'reload config';

COMMIT;
