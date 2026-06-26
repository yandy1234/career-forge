import { create } from 'zustand';
import { supabase } from '../db/supabase';

interface Character {
  id: string;
  name: string;
  gender: string;
  age: number;
  level: number;
  experience: number;
  energy: number;
  money: number;
  action_points: number;
  industry: string;
  function: string;
  education: string;
  major: string;
  start_level: string;
  company_size: string;
  game_date: string;
  active_event?: any;
  unlocked_npcs?: string[];
  project_day: number;
  current_project?: any;
  game_tasks: any[];
  completed_projects?: string[];
  npc_affinities?: Record<string, number>;
  npc_conversations?: Record<string, any[]>;
  talked_today?: string[];
  is_fired?: boolean;
  projects_since_promotion?: number;
  meeting_cards?: string[];
  npc_roles?: Record<string, string>;
  project_net_money?: number;
  tutorials?: Record<string, boolean>;
}

interface GameState {
  character: Character | null;
  setCharacter: (char: Character | null) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  loadCharacter: () => Promise<void>;
}

export const useGameStore = create<GameState>((set) => ({
  character: null,
  setCharacter: (char) => set({ character: char }),
  loading: true,
  setLoading: (loading) => set({ loading }),
  loadCharacter: async () => {
    set({ loading: true });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        set({ character: null, loading: false });
        return;
      }
      
      const { data, error } = await supabase
        .from('characters')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
        
      if (error) {
        console.error('Error loading character:', error);
      }
      
      set({ character: data, loading: false });
    } catch (e) {
      console.error(e);
      set({ loading: false });
    }
  }
}));
