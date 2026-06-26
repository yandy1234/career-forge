import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from './db/supabase';
import { useGameStore } from './store';
import Login from './pages/Login';
import CharacterCreation from './pages/CharacterCreation';
import MainGame from './pages/MainGame';
import Dialog from './pages/Dialog';
import Skills from './pages/Skills';
import Network from './pages/Network';
import Meeting from './pages/Meeting';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div className="h-screen w-screen flex items-center justify-center bg-[#FFF3E0] text-[#8B5A2B] font-pixel text-2xl animate-pulse">正在加载游戏...</div>;
  }

  if (!session) {
    return <Navigate to="/login" />;
  }

  return <>{children}</>;
}

import { AudioPlayer } from './components/AudioPlayer';

function GameWrapper({ children }: { children: React.ReactNode }) {
  const { character, loading, loadCharacter } = useGameStore();
  const location = useLocation();

  useEffect(() => {
    loadCharacter();
  }, [loadCharacter]);

  if (loading) {
    return <div className="h-screen w-screen flex items-center justify-center bg-[#FFF3E0] text-[#8B5A2B] font-pixel text-2xl animate-pulse">正在读取存档...</div>;
  }

  if (!character && location.pathname !== '/create') {
    return <Navigate to="/create" />;
  }

  if (character && !character.is_fired && location.pathname === '/create') {
    return <Navigate to="/" />;
  }

  return (
    <>
      {location.pathname !== '/create' && <AudioPlayer />}
      {children}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="w-screen h-screen bg-background overflow-hidden relative">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/create" element={
            <PrivateRoute>
              <GameWrapper>
                <CharacterCreation />
              </GameWrapper>
            </PrivateRoute>
          } />
          <Route path="/" element={
            <PrivateRoute>
              <GameWrapper>
                <MainGame />
              </GameWrapper>
            </PrivateRoute>
          } />
          <Route path="/dialog/:npcId" element={
            <PrivateRoute>
              <GameWrapper>
                <Dialog />
              </GameWrapper>
            </PrivateRoute>
          } />
          <Route path="/skills" element={
            <PrivateRoute>
              <GameWrapper>
                <Skills />
              </GameWrapper>
            </PrivateRoute>
          } />
          <Route path="/network" element={
            <PrivateRoute>
              <GameWrapper>
                <Network />
              </GameWrapper>
            </PrivateRoute>
          } />
          <Route path="/meeting/:taskId" element={
            <PrivateRoute>
              <GameWrapper>
                <Meeting />
              </GameWrapper>
            </PrivateRoute>
          } />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
