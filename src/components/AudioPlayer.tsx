import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useGameStore } from '../store';
import { toggleAudio, isAudioPlaying, updateBGMTheme } from '../lib/audio';

export function AudioPlayer() {
  const [playing, setPlaying] = useState(isAudioPlaying());
  const location = useLocation();
  const { character } = useGameStore();

  useEffect(() => {
    if (!playing) return;

    let theme: 'main' | 'event' | 'meeting' = 'main';

    if (location.pathname.startsWith('/meeting')) {
      theme = 'meeting';
    } else if (character?.active_event) {
      theme = 'event';
    } else {
      theme = 'main';
    }

    updateBGMTheme(theme);
  }, [location.pathname, character?.active_event, playing]);

  const handleToggle = async () => {
    await toggleAudio();
    setPlaying(isAudioPlaying());
  };

  return (
    <button 
      onClick={handleToggle}
      className="fixed top-4 right-4 z-50 bg-[#FFF3E0] border-[3px] border-[#5D4037] text-[#8B5A2B] p-2 rounded-full shadow-card hover:bg-[#FFE0B2] transition-colors flex items-center justify-center w-10 h-10"
      title="Toggle BGM"
    >
      {playing ? '🎵' : '🔇'}
    </button>
  );
}