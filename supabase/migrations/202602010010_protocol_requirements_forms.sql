-- Migration: Protocol Requirements Forms
-- Purpose: Per-protocol requirement forms (checklist, video input, link input, video preview, video library QC)
-- so projects can advance from ingestion through distribution with a seamless experience.

BEGIN;

-- Protocol definitions: each pipeline step has a form type and config
CREATE TABLE IF NOT EXISTS public.protocol_definitions (
    step_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    owner TEXT NOT NULL,
    form_type TEXT NOT NULL CHECK (form_type IN ('checklist', 'video_input', 'link_input', 'video_preview', 'video_library_qc')),
    form_config JSONB NOT NULL DEFAULT '{}'::JSONB,
    sort_order INTEGER NOT NULL DEFAULT 0
);

COMMENT ON TABLE public.protocol_definitions IS 'Defines the requirements form for each pipeline step (ingestion → distribution)';
COMMENT ON COLUMN public.protocol_definitions.form_type IS 'checklist | video_input | link_input | video_preview | video_library_qc';
COMMENT ON COLUMN public.protocol_definitions.form_config IS 'Schema for the form: items[] for checklist, label/placeholder for link_input, etc.';

-- Per-project, per-step requirement responses (flexible payload)
CREATE TABLE IF NOT EXISTS public.protocol_requirement_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    step_id INTEGER NOT NULL REFERENCES public.protocol_definitions(step_id),
    payload JSONB NOT NULL DEFAULT '{}'::JSONB,
    completed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(project_id, step_id)
);

COMMENT ON TABLE public.protocol_requirement_responses IS 'Stores form responses per project per step (checklist state, links, video refs, QC decisions)';

CREATE INDEX IF NOT EXISTS idx_protocol_responses_project ON public.protocol_requirement_responses(project_id);
CREATE INDEX IF NOT EXISTS idx_protocol_responses_step ON public.protocol_requirement_responses(step_id);

ALTER TABLE public.protocol_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.protocol_requirement_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read protocol_definitions" ON public.protocol_definitions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read write protocol_responses" ON public.protocol_requirement_responses FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Seed default protocol definitions (ingestion → distribution)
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

COMMIT;

NOTIFY pgrst, 'reload config';
