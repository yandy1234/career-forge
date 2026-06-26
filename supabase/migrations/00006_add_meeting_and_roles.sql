ALTER TABLE characters ADD COLUMN meeting_cards JSONB DEFAULT '[]'::jsonb;
ALTER TABLE characters ADD COLUMN npc_roles JSONB DEFAULT '{}'::jsonb;
