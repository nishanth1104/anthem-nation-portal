-- Add production tracking columns to projects
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS editor_id UUID REFERENCES profiles(id),
ADD COLUMN IF NOT EXISTS pipeline_step INTEGER DEFAULT 1;

-- Add comment for clarity
COMMENT ON COLUMN projects.editor_id IS 'The ID of the staff member (editor) assigned to this project';
COMMENT ON COLUMN projects.pipeline_step IS 'Current step in the 5-step production pipeline';
