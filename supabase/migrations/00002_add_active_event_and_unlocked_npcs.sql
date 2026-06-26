ALTER TABLE characters ADD COLUMN active_event JSONB;
ALTER TABLE characters ADD COLUMN unlocked_npcs JSONB DEFAULT '[]'::jsonb;
