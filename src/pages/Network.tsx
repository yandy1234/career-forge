import { useGameStore } from '../store';
import { useNavigate } from 'react-router-dom';

export default function Network() {
  const { character } = useGameStore();
  const navigate = useNavigate();

  if (!character) return null;

  const unlockedNpcs = character.unlocked_npcs || [];

  return (
    <div className="h-full w-full p-4 flex flex-col max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl text-[#8B5A2B] font-pixel text-glow">👋 同事网络</h2>
        <button className="btn-pixel" onClick={() => navigate('/')}>返回首页</button>
      </div>

      <div className="card-pixel flex-1 flex flex-col gap-4 overflow-y-auto bg-[#FFF8E7] border-[4px] border-[#5D4037]">
        <h3 className="font-pixel text-[#3E2723] border-b-[4px] border-[#5D4037]/20 pb-2">联系人列表</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
          {/* Default Mentor */}
          <div className="border-[3px] border-[#5D4037] bg-[#FFF3E0] p-4 hover:border-[#8B5A2B] transition-colors flex flex-col justify-between shadow-sm rounded">
            <div>
              <h4 className="font-pixel text-lg text-[#3E2723] mb-2">导师</h4>
              <p className="font-terminal text-[#795548] font-bold text-sm mb-2">带你入行的前辈，经验丰富。</p>
              <p className="font-terminal text-sm text-[#4CAF50] font-bold mb-4">好感度: {character.npc_affinities?.['导师'] ?? 60}/100</p>
            </div>
            <button className="btn-pixel-accent" onClick={() => navigate('/dialog/导师')}>交谈</button>
          </div>

          {unlockedNpcs.length === 0 && (
            <div className="border-[3px] border-dashed border-[#5D4037]/30 bg-[#FFF3E0]/50 p-4 flex items-center justify-center text-[#795548] font-terminal font-bold rounded">
              &gt;&gt; 暂无其他同事，请留意日常突发事件 &lt;&lt;
            </div>
          )}

          {unlockedNpcs.map((npc, idx) => (
            <div key={idx} className="border-[3px] border-[#5D4037] bg-[#FFF3E0] p-4 hover:border-[#8B5A2B] transition-colors flex flex-col justify-between shadow-sm rounded">
              <div>
                <h4 className="font-pixel text-lg text-[#3E2723] mb-2">{npc}</h4>
                <p className="font-terminal text-[#795548] font-bold text-sm mb-2">角色: {character.npc_roles?.[npc] || '普通同事'}</p>
                <p className="font-terminal text-sm text-[#4CAF50] font-bold mb-4">好感度: {character.npc_affinities?.[npc] ?? 60}/100</p>
              </div>
              <button className="btn-pixel-accent" onClick={() => navigate(`/dialog/${encodeURIComponent(npc)}`)}>交谈</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
