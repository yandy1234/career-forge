ALTER TABLE characters ADD COLUMN project_day INTEGER DEFAULT 1;
ALTER TABLE characters ADD COLUMN current_project JSONB;
ALTER TABLE characters ADD COLUMN game_tasks JSONB DEFAULT '[]'::jsonb;
