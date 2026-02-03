-- Add clip estimation and tracking to projects
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS estimated_clips INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS delivered_clips INTEGER DEFAULT 0;

COMMENT ON COLUMN projects.estimated_clips IS 'Number of clips projected for the primary video deliverable';
COMMENT ON COLUMN projects.delivered_clips IS 'Total count of clips actually turned in for this project';
