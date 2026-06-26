import { useGameStore } from '../store';
import { useNavigate } from 'react-router-dom';

export default function Skills() {
  const { character } = useGameStore();
  const navigate = useNavigate();

  if (!character) return null;

  // 根据游戏状态动态计算技能等级
  // 沟通表达基于解锁的NPC数量和对话记录
  const commLevel = Math.min(10, 1 + Math.floor((character.unlocked_npcs?.length || 0) / 2) + Math.floor(Object.keys(character.npc_conversations || {}).length / 5));
  // 逻辑思维基于完成的项目数
  const logicLevel = Math.min(10, 1 + (character.completed_projects?.length || 0));
  // 时间管理基于经验值和当前剩余的能量/行动点管理情况，简化为经验值除以500
  const timeLevel = Math.min(10, 1 + Math.floor(character.experience / 500));
  // 情商基于所有NPC的平均好感度
  const affinities = Object.values(character.npc_affinities || {});
  const avgAffinity = affinities.length > 0 ? affinities.reduce((sum, val) => sum + val, 0) / affinities.length : 60;
  const eqLevel = Math.min(10, 1 + Math.floor((avgAffinity - 50) / 10));

  const CORE_SKILLS = [
    { id: 'comm', name: '沟通表达', level: commLevel },
    { id: 'logic', name: '逻辑思维', level: logicLevel },
    { id: 'time', name: '时间管理', level: timeLevel },
    { id: 'eq', name: '情商', level: Math.max(1, eqLevel) },
  ];

  // 职位对应的专业技能等级
  const proLevelA = Math.min(10, character.level);
  const proLevelB = Math.max(1, character.level - 1);

  // 根据行业和职能定义专业技能名称
  let proSkills = [{name: '核心专业能力', level: proLevelA}, {name: '跨界协作能力', level: proLevelB}];
  switch(character.function) {
    case '技术': proSkills = [{name: '架构设计', level: proLevelA}, {name: '代码质量', level: proLevelB}]; break;
    case '产品': proSkills = [{name: '需求分析', level: proLevelA}, {name: '原型交互', level: proLevelB}]; break;
    case '运营': proSkills = [{name: '数据分析', level: proLevelA}, {name: '活动策划', level: proLevelB}]; break;
    case '市场': proSkills = [{name: '品牌公关', level: proLevelA}, {name: '渠道拓展', level: proLevelB}]; break;
    case '人事': proSkills = [{name: '招聘面试', level: proLevelA}, {name: '组织发展', level: proLevelB}]; break;
    case '财务': proSkills = [{name: '成本核算', level: proLevelA}, {name: '资金预算', level: proLevelB}]; break;
    case '销售': proSkills = [{name: '客户拓展', level: proLevelA}, {name: '商务谈判', level: proLevelB}]; break;
    case '设计': proSkills = [{name: '视觉表现', level: proLevelA}, {name: '设计规范', level: proLevelB}]; break;
  }

  // 管理技能：经理(level=3)及以上解锁
  const isManager = character.level >= 3;
  const mgmtLevelA = isManager ? Math.max(1, character.level - 2) : 0;
  const mgmtLevelB = isManager ? Math.max(1, character.level - 3) : 0;

  return (
    <div className="h-full w-full p-4 flex flex-col max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl text-[#8B5A2B] font-pixel text-glow">🏡 技能树</h2>
        <button className="btn-pixel" onClick={() => navigate('/')}>返回首页</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto pb-8">
        <div className="card-pixel flex flex-col gap-4">
          <h3 className="font-pixel text-[#3E2723] border-b-[4px] border-[#5D4037]/20 pb-2">通用能力</h3>
          {CORE_SKILLS.map(skill => (
            <div key={skill.id} className="flex flex-col gap-2">
              <div className="flex justify-between font-terminal text-lg text-[#3E2723] font-bold">
                <span>{skill.name}</span>
                <span className="text-[#4CAF50]">Lv.{skill.level}</span>
              </div>
              <div className="progress-bar-container h-2">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className={`progress-block ${i < skill.level ? '!bg-[#4CAF50]' : 'bg-transparent'}`}></div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="card-pixel flex flex-col gap-4">
          <h3 className="font-pixel text-[#3E2723] border-b-[4px] border-[#5D4037]/20 pb-2">专业技能: {character.function}</h3>
          {proSkills.map((skill, idx) => (
            <div key={idx} className="flex flex-col gap-2">
              <div className="flex justify-between font-terminal text-lg text-[#3E2723] font-bold">
                <span>{skill.name}</span>
                <span className="text-[#FFD54F]">Lv.{skill.level}</span>
              </div>
              <div className="progress-bar-container h-2">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className={`progress-block ${i < skill.level ? '!bg-[#FFD54F]' : 'bg-transparent'}`}></div>
                ))}
              </div>
            </div>
          ))}
          
          {isManager && (
            <>
              <h3 className="font-pixel text-[#D32F2F] border-b-[4px] border-[#5D4037]/20 pb-2 mt-4">管理技能</h3>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between font-terminal text-lg text-[#3E2723] font-bold">
                  <span>团队管理</span>
                  <span className="text-[#D32F2F]">Lv.{mgmtLevelA}</span>
                </div>
                <div className="progress-bar-container h-2 !border-[#D32F2F]">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className={`progress-block ${i < mgmtLevelA ? '!bg-[#D32F2F]' : 'bg-transparent'}`}></div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between font-terminal text-lg text-[#3E2723] font-bold">
                  <span>战略规划</span>
                  <span className="text-[#D32F2F]">Lv.{mgmtLevelB}</span>
                </div>
                <div className="progress-bar-container h-2 !border-[#D32F2F]">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className={`progress-block ${i < mgmtLevelB ? '!bg-[#D32F2F]' : 'bg-transparent'}`}></div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
