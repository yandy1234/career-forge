CREATE TABLE characters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  name TEXT NOT NULL,
  gender TEXT NOT NULL,
  age INTEGER NOT NULL,
  avatar_url TEXT,
  
  education TEXT NOT NULL,
  major TEXT NOT NULL,
  background TEXT,
  
  mbti TEXT NOT NULL,
  values TEXT[] NOT NULL,
  risk_preference TEXT NOT NULL,
  work_style TEXT NOT NULL,
  
  industry TEXT NOT NULL,
  function TEXT NOT NULL,
  company_size TEXT NOT NULL,
  start_level TEXT NOT NULL,
  
  level INTEGER DEFAULT 1,
  experience INTEGER DEFAULT 0,
  energy INTEGER DEFAULT 100,
  money INTEGER DEFAULT 5000,
  action_points INTEGER DEFAULT 50,
  
  skills JSONB DEFAULT '{}'::jsonb,
  relationships JSONB DEFAULT '{}'::jsonb,
  inventory JSONB DEFAULT '[]'::jsonb,
  timeline JSONB DEFAULT '[]'::jsonb,
  
  game_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE npcs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  personality JSONB NOT NULL,
  work_style TEXT NOT NULL,
  communication_style TEXT NOT NULL,
  
  appearance TEXT,
  background TEXT,
  goals TEXT[] DEFAULT '{}',
  secrets TEXT[] DEFAULT '{}',
  
  current_mood INTEGER DEFAULT 50,
  relationship_scores JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE npc_memories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  npc_id UUID REFERENCES npcs(id) ON DELETE CASCADE,
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
  
  event_type TEXT NOT NULL,
  event_summary TEXT NOT NULL,
  emotional_impact INTEGER NOT NULL,
  importance INTEGER DEFAULT 5,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE game_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  character_id UUID REFERENCES characters(id) ON DELETE CASCADE,
  
  event_type TEXT NOT NULL,
  severity INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  
  dialogue JSONB DEFAULT '[]'::jsonb,
  choices JSONB DEFAULT '[]'::jsonb,
  outcomes JSONB DEFAULT '[]'::jsonb,
  
  chosen_choice INTEGER,
  outcome TEXT,
  effects JSONB,
  
  trigger_date TIMESTAMP WITH TIME ZONE NOT NULL,
  resolved_date TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own characters" ON characters
  FOR ALL TO authenticated
  USING (auth.uid() = user_id);

ALTER TABLE npcs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read npcs" ON npcs
  FOR SELECT TO authenticated
  USING (true);

ALTER TABLE npc_memories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their character's npc memories" ON npc_memories
  FOR SELECT TO authenticated
  USING (character_id IN (SELECT id FROM characters WHERE user_id = auth.uid()));

ALTER TABLE game_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own game events" ON game_events
  FOR ALL TO authenticated
  USING (character_id IN (SELECT id FROM characters WHERE user_id = auth.uid()));
