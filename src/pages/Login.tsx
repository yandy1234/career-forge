import { useState } from 'react';
import { supabase } from '../db/supabase';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGuestLogin = async () => {
    setLoading(true);
    // Use random email and password for quick play
    const randomId = Math.random().toString(36).substring(7);
    const email = `guest_${randomId}@careerforge.com`;
    const password = `Pass${Math.random()}`;

    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (!signUpError) {
        navigate('/');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full relative z-10">
      <div className="absolute inset-0 bg-[#FFF3E0] pointer-events-none">
        {/* 温馨乡村渐变背景 */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#81C784]/30 to-[#FFE0B2]/50"></div>
      </div>
      
      <div className="z-10 text-center mb-12">
        <h1 className="text-4xl md:text-6xl text-[#8B5A2B] font-pixel text-glow mb-4">星谷职场模拟</h1>
        <p className="text-[#3E2723] text-sm md:text-base font-terminal tracking-widest font-bold">~ 在温馨的打工生活中成长 ~</p>
      </div>

      <div className="card-pixel w-full max-w-sm mx-4 z-10 flex flex-col items-center p-8 bg-[#FFF8E7] border-[4px] border-[#5D4037] shadow-card">
        <p className="mb-8 text-center text-[#795548] text-sm font-terminal font-bold">整理行装中... 准备进入新生活</p>
        
        <button 
          onClick={handleGuestLogin}
          disabled={loading}
          className="btn-pixel w-full"
        >
          {loading ? '正在搬家...' : '开始新生活 (访客登录)'}
        </button>
      </div>
    </div>
  );
}
