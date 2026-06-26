import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../db/supabase';
import { useGameStore } from '../store';

const INDUSTRIES = ['互联网', '金融', '医疗', '教育', '制造', '媒体'];
const FUNCTIONS = ['技术', '产品', '运营', '市场', '人事', '财务'];
const MBTI_TYPES = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESTP', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];

export default function CharacterCreation() {
  const navigate = useNavigate();
  const { loadCharacter } = useGameStore();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    gender: '男',
    age: 22,
    education: '本科',
    major: '计算机科学',
    mbti: 'INTJ',
    industry: '互联网',
    function: '技术',
    company_size: '初创',
  });

  const handleChange = (e: any) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!formData.name) return;
    
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    try {
      // 先删除旧角色（如果有的话）以支持重新开始游戏
      await supabase.from('characters').delete().eq('user_id', user.id);

      const { error } = await supabase.from('characters').insert({
        user_id: user.id,
        name: formData.name,
        gender: formData.gender,
        age: Number(formData.age),
        education: formData.education,
        major: formData.major,
        mbti: formData.mbti,
        industry: formData.industry,
        function: formData.function,
        company_size: formData.company_size,
        start_level: '初级专员',
        level: 1,
        risk_preference: '中立',
        work_style: '独立',
        values: ['成就', '创新'],
      });

      if (!error) {
        await loadCharacter();
        navigate('/');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto p-4 sm:p-8 relative">
      <div className="max-w-2xl mx-auto z-10 relative">
        <h1 className="text-2xl text-[#8B5A2B] font-pixel text-glow mb-8 text-center">📝 创建你的角色</h1>
        
        <form onSubmit={handleSubmit} className="card-pixel flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 基本信息 */}
            <div className="flex flex-col gap-2">
              <label className="text-[#3E2723] font-pixel text-xs">姓名</label>
              <input 
                type="text" name="name" value={formData.name} onChange={handleChange} required
                className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold"
              />
            </div>
            <div className="flex gap-4">
              <div className="flex flex-col gap-2 flex-1">
                <label className="text-[#3E2723] font-pixel text-xs">性别</label>
                <select name="gender" value={formData.gender} onChange={handleChange} className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold">
                  <option>男</option>
                  <option>女</option>
                  <option>其他</option>
                </select>
              </div>
              <div className="flex flex-col gap-2 flex-1">
                <label className="text-[#3E2723] font-pixel text-xs">年龄</label>
                <input type="number" name="age" value={formData.age} onChange={handleChange} min="18" max="60" className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold" />
              </div>
            </div>

            {/* 背景 */}
            <div className="flex flex-col gap-2">
              <label className="text-[#3E2723] font-pixel text-xs">学历</label>
              <select name="education" value={formData.education} onChange={handleChange} className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold">
                <option>高中</option>
                <option>大专</option>
                <option>本科</option>
                <option>硕士</option>
                <option>博士</option>
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[#3E2723] font-pixel text-xs">专业</label>
              <input type="text" name="major" value={formData.major} onChange={handleChange} className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold" />
            </div>

            {/* 性格特质 */}
            <div className="flex flex-col gap-2">
              <label className="text-[#3E2723] font-pixel text-xs">MBTI 性格</label>
              <select name="mbti" value={formData.mbti} onChange={handleChange} className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold">
                {MBTI_TYPES.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>

            {/* 职业起点 */}
            <div className="flex flex-col gap-2">
              <label className="text-[#3E2723] font-pixel text-xs">行业</label>
              <select name="industry" value={formData.industry} onChange={handleChange} className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold">
                {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[#3E2723] font-pixel text-xs">职能</label>
              <select name="function" value={formData.function} onChange={handleChange} className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold">
                {FUNCTIONS.map(f => <option key={f}>{f}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[#3E2723] font-pixel text-xs">公司规模</label>
              <select name="company_size" value={formData.company_size} onChange={handleChange} className="bg-[#FFF3E0] border-4 border-[#5D4037] text-[#3E2723] p-2 outline-none focus:border-[#4CAF50] font-terminal text-lg font-bold">
                <option>初创</option>
                <option>中小型</option>
                <option>大型</option>
                <option>跨国</option>
              </select>
            </div>
          </div>

          <div className="mt-8 text-center">
            <button type="submit" disabled={loading} className="btn-pixel-accent text-lg px-8 py-4">
              {loading ? 'GENERATING...' : 'ENTER_WORLD()'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
