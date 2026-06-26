ALTER TABLE characters ADD COLUMN completed_projects JSONB DEFAULT '[]'::jsonb;
ALTER TABLE characters ADD COLUMN npc_affinities JSONB DEFAULT '{}'::jsonb;
ALTER TABLE characters ADD COLUMN npc_conversations JSONB DEFAULT '{}'::jsonb;
ALTER TABLE characters ADD COLUMN talked_today JSONB DEFAULT '[]'::jsonb;
ALTER TABLE characters ADD COLUMN is_fired BOOLEAN DEFAULT false;
