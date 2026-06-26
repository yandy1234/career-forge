import { useEffect, useState, useRef, useCallback } from 'react';
import { useGameStore } from '../store';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../db/supabase';
import { TutorialModal } from '../components/TutorialModal';

const CARD_CATEGORIES = {
  RATIONAL: '理性类',
  EMOTIONAL: '感性类',
  POWER: '权力类'
};

// 克制关系：理性 > 权力 > 感性 > 理性
const CARDS = [
  { id: 'logic', name: '严密逻辑', category: 'RATIONAL', power: 25, desc: '用数据和逻辑论证。克制【权力】，被【感性】克制' },
  { id: 'data', name: '数据分析', category: 'RATIONAL', power: 20, desc: '展示客观数据。克制【权力】，被【感性】克制' },
  { id: 'pie', name: '职场画饼', category: 'EMOTIONAL', power: 25, desc: '描绘美好愿景。克制【理性】，被【权力】克制' },
  { id: 'emotion', name: '情感绑架', category: 'EMOTIONAL', power: 20, desc: '用交情博取同情。克制【理性】，被【权力】克制' },
  { id: 'authority', name: '搬出高层', category: 'POWER', power: 30, desc: '“这是老板的意思”。克制【感性】，被【理性】克制' },
  { id: 'blame', name: '果断甩锅', category: 'POWER', power: 20, desc: '将责任推给外部环境。克制【感性】，被【理性】克制' },
];

export default function Meeting() {
  const { taskId } = useParams();
  const { character, setCharacter } = useGameStore();
  const navigate = useNavigate();
  
  const [progress, setProgress] = useState(50);
  const [round, setRound] = useState(1);
  const [logs, setLogs] = useState<string[]>(['会议正式开始。各部门代表已经就坐。']);
  const [isNpcTurn, setIsNpcTurn] = useState(false);
  const [gameOver, setGameOver] = useState<'win' | 'lose' | null>(null);
  const [npcIntent, setNpcIntent] = useState<typeof CARDS[0] | null>(null);
  const [activeTutorial, setActiveTutorial] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  });

  useEffect(() => {
    if (!character) return;
    const t = character.tutorials || {};
    if (!t['meeting_intro']) {
      setActiveTutorial('meeting_intro');
    }
  }, [character]);

  const handleCloseTutorial = async () => {
    if (!character) return;
    const newT = { ...(character.tutorials || {}), 'meeting_intro': true };
    setActiveTutorial(null);
    try {
      const { data } = await supabase.from('characters').update({ tutorials: newT }).eq('id', character.id).select().single();
      if (data) setCharacter(data);
    } catch(e) {
      console.error(e);
    }
  };

  const generateNpcIntent = useCallback(() => {
    const card = CARDS[Math.floor(Math.random() * CARDS.length)];
    setNpcIntent(card);
    
    const HINTS = {
      RATIONAL: [
        "对手正翻阅着一份厚厚的数据报表，推了推眼镜...",
        "对手在白板上画了一个复杂的流程图，敲了敲笔端...",
        "对手打开了电脑上的数据看板，神情专注而冷静...",
        "对手条理清晰地列出了三个要点，似乎准备逐一论证..."
      ],
      EMOTIONAL: [
        "对手叹了口气，目光诚恳地看向参会众人，似乎想说些什么...",
        "对手微微前倾，语气变得柔和，试图拉近与大家的距离...",
        "对手拍了拍胸口，显得有些激动，似乎准备大打感情牌...",
        "对手提起了团队最近的辛劳，眼神中流露出一丝疲惫与期盼..."
      ],
      POWER: [
        "对手身体后仰，双手交叉，时不时地瞥向大老板所在的座位...",
        "对手清了清嗓子，语气突然变得强硬且不容置疑...",
        "对手直接搬出了公司今年的核心战略，眼神充满压迫感...",
        "对手看了一下手表，似乎不想再浪费时间讨论，准备一锤定音..."
      ]
    };

    const isFake = Math.random() < 0.3;
    let hintCategory = card.category;

    if (isFake) {
      // 故意放出假意图，诱导玩家打出被自己克制的牌
      // 理性 > 权力 > 感性 > 理性
      if (card.category === 'RATIONAL') hintCategory = 'EMOTIONAL'; // 希望玩家出POWER，被RATIONAL克制
      else if (card.category === 'POWER') hintCategory = 'RATIONAL'; // 希望玩家出EMOTIONAL，被POWER克制
      else if (card.category === 'EMOTIONAL') hintCategory = 'POWER'; // 希望玩家出RATIONAL，被EMOTIONAL克制
    }

    const categoryHints = HINTS[hintCategory as keyof typeof HINTS];
    const hint = categoryHints[Math.floor(Math.random() * categoryHints.length)];
    
    setLogs(prev => [...prev, `[对手意向预测] ${hint}`]);
  }, []);

  // 初始化第一回合意图
  useEffect(() => {
    if (!npcIntent && character) {
      generateNpcIntent();
    }
  }, [character, npcIntent, generateNpcIntent]);

  if (!character) return null;

  const currentTask = character.game_tasks?.find(t => t.id === taskId);
  if (!currentTask) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <p className="text-[#3E2723] font-pixel">找不到会议数据，或已被处理。</p>
        <button className="btn-pixel ml-4" onClick={() => navigate('/')}>返回</button>
      </div>
    );
  }

  const handleCardUse = (playerCard: typeof CARDS[0]) => {
    if (isNpcTurn || gameOver || !npcIntent) return;
    
    setIsNpcTurn(true);

    const npcCard = npcIntent;
    let playerMultiplier = 1;
    let npcMultiplier = 1;
    let battleLog = `[第${round}回合] 你打出了【${playerCard.name}】，对手打出了【${npcCard.name}】。`;

    // 判断克制关系: RATIONAL > POWER > EMOTIONAL > RATIONAL
    const isPlayerCounter = 
      (playerCard.category === 'RATIONAL' && npcCard.category === 'POWER') ||
      (playerCard.category === 'POWER' && npcCard.category === 'EMOTIONAL') ||
      (playerCard.category === 'EMOTIONAL' && npcCard.category === 'RATIONAL');
      
    const isNpcCounter = 
      (npcCard.category === 'RATIONAL' && playerCard.category === 'POWER') ||
      (npcCard.category === 'POWER' && playerCard.category === 'EMOTIONAL') ||
      (npcCard.category === 'EMOTIONAL' && playerCard.category === 'RATIONAL');

    if (isPlayerCounter) {
      playerMultiplier = 1.5;
      npcMultiplier = 0.5;
      battleLog += `\n你的【${playerCard.category}】克制了对手的【${npcCard.category}】！效果大增！`;
    } else if (isNpcCounter) {
      playerMultiplier = 0.5;
      npcMultiplier = 1.5;
      battleLog += `\n对手的【${npcCard.category}】克制了你的【${playerCard.category}】！你的效果被压制！`;
    } else {
      battleLog += `\n双方势均力敌。`;
    }

    let playerDelta = Math.floor(playerCard.power * playerMultiplier);
    let npcDelta = Math.floor(npcCard.power * npcMultiplier);

    // 难度调节
    if (character.level >= 3) npcDelta += 5;
    if (character.level >= 4) npcDelta += 10;

    // 晋升答辩特殊机制：推进进度减半，且NPC难度更高
    if (currentTask?.is_promotion) {
      playerDelta = Math.floor(playerDelta * 0.5);
      npcDelta = Math.floor(npcDelta * 0.6); // 减去40%而不是50%，让对方相对更强
      battleLog += `\n(高层答辩：你的推进效率减半)`;
    }

    const progressDelta = playerDelta - npcDelta;
    const newProgress = Math.min(100, Math.max(0, progress + progressDelta));
    setProgress(newProgress);
    
    setLogs(prev => [
      ...prev,
      battleLog,
      `会议进度变化：${progressDelta > 0 ? '+' : ''}${progressDelta}%`
    ]);

    if (newProgress >= 100) {
      handleGameOver('win');
      return;
    } else if (newProgress <= 0) {
      handleGameOver('lose');
      return;
    }

    // 延迟后进行下一回合
    setTimeout(() => {
      setRound(r => r + 1);
      generateNpcIntent();
      setIsNpcTurn(false);
    }, 2000);
  };

  const handleGameOver = async (result: 'win' | 'lose') => {
    setGameOver(result);
    setLogs(prev => [
      ...prev,
      result === 'win' ? '★★★ 辩论胜利！你成功主导了会议并拿下了资源！' : '☠️ 辩论失败！你在会议上被彻底压制。'
    ]);

    let newExp = character.experience;
    let newMoney = character.money;
    let newProjectNetMoney = character.project_net_money || 0;
    let newAp = character.action_points;
    let updatedTasks = [...character.game_tasks];
    let newLevel = character.level;
    let newStartLevel = character.start_level;
    let newProjectsSincePromotion = character.projects_since_promotion || 0;
    let promotionMsg = "";

    if (result === 'win') {
      const bonus = currentTask.money_reward + Math.floor(200 * Math.pow(2.2, character.level - 1));
      newExp += currentTask.exp_reward * 2;
      newMoney += bonus; // 会议额外奖励
      newProjectNetMoney += bonus;
      
      // 胜利：获得相当于2个任务的AP（约90%最大AP）
      const maxAp = 50 + (character.level - 1) * 50;
      const extraAp = Math.floor(maxAp * 0.9);
      newAp += extraAp;
      
      if (currentTask.is_promotion) {
        newLevel = Math.min(newLevel + 1, 5);
        newProjectsSincePromotion = 0;
        const titles = ["初级专员", "高级专员", "经理", "总监", "CEO"];
        newStartLevel = titles[newLevel - 1];
        newMoney += 5000 * newLevel; // 晋升奖金
        promotionMsg = `🎉 恭喜你通过了晋升答辩！\n你已晋升为：${newStartLevel}，并获得了 ${5000 * newLevel} 元奖金！`;
      }
      
    } else {
      newExp += Math.floor(currentTask.exp_reward / 2);
      
      if (!currentTask.is_promotion) {
        // 失败：指派2个额外的补救任务
        const maxAp = 50 + (character.level - 1) * 50;
        const baseTaskAp = Math.floor(maxAp * 0.45);
        const levelMultiplier = Math.pow(2.2, character.level - 1);
        const baseMoney = Math.floor(100 * levelMultiplier);
        
        for (let i = 0; i < 2; i++) {
          updatedTasks.push({
            id: `meeting_penalty_${Date.now()}_${i}`,
            name: `[会议补救] 补充说明与返工调整 ${i+1}`,
            ap_cost: baseTaskAp,
            exp_reward: 10 * character.level,
            money_reward: baseMoney,
            is_priority: true,
            completed: false,
            created_day: character.project_day
          });
        }
      } else {
        promotionMsg = "❌ 晋升答辩失败！\n高层对你的表现不满意，你需要休整后重新发起挑战。";
      }
    }

    // 如果是晋升答辩且失败，则保留任务，否则标记为完成
    if (!(currentTask.is_promotion && result === 'lose')) {
      updatedTasks = updatedTasks.map(t => 
        t.id === taskId ? { ...t, completed: true, completed_day: character.project_day } : t
      );
    }

    let newAffinities = { ...character.npc_affinities };

    try {
      const { data } = await supabase
        .from('characters')
        .update({ 
          experience: newExp,
          money: newMoney,
          action_points: newAp,
          project_net_money: newProjectNetMoney,
          game_tasks: updatedTasks,
          npc_affinities: newAffinities,
          level: newLevel,
          start_level: newStartLevel,
          projects_since_promotion: newProjectsSincePromotion
        })
        .eq('id', character.id)
        .select()
        .single();
      
      if (data) {
        setCharacter(data);
        if (promotionMsg) {
          alert(promotionMsg);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="h-full w-full p-4 flex flex-col max-w-5xl mx-auto gap-4 overflow-y-auto">
      {activeTutorial === 'meeting_intro' && (
        <TutorialModal 
          title="新手指南：会议辩论" 
          content={<p>这是一场会议辩论，你需要打出卡牌来说服对手。卡牌存在克制关系：<br/><br/>【理性类】克制【权力类】<br/>【权力类】克制【感性类】<br/>【感性类】克制【理性类】<br/><br/>仔细观察日志里描述的“对手神态和动作”，猜测对方即将打出什么牌，然后打出克制它的卡牌以获得额外威力！<br/><br/><span className="text-destructive font-bold">注意：对手的描述有 30% 的可能是故意骗你的哦！</span><br/><br/>💡 <b>新手建议：</b>如果会议一直输导致AP和能量耗尽，可以先退回去做些普通任务，或者多和同事聊天刷好感，之后再把会议【委派】给他们代替你开会！</p>}
          onClose={handleCloseTutorial}
        />
      )}
      <div className="flex justify-between items-center bg-[#FFF8E7] p-4 border-[4px] border-[#5D4037] shadow-card rounded shrink-0 flex-col md:flex-row gap-4 md:gap-0">
        <div>
          <h2 className={`text-xl md:text-2xl font-pixel ${currentTask?.is_promotion ? 'text-[#F57F17]' : 'text-[#8B5A2B]'}`}>
            💬 {currentTask?.is_promotion ? '【高层答辩】' : '会议辩论'}: {currentTask.name}
          </h2>
          <p className="text-sm font-terminal text-[#795548] font-bold mt-1">
            {currentTask?.is_promotion 
              ? '警告：这是一场严苛的晋升答辩，高层非常挑剔，你的推进效率减半，对方施压加剧！' 
              : '你的辩论表现将决定资源的倾斜与项目的成败。'}
          </p>
        </div>
        {(gameOver || isNpcTurn) && !gameOver && <span className="text-[#8B5A2B] font-pixel animate-pulse">对方思考中...</span>}
      </div>

      <div className="flex-1 flex flex-col md:flex-row gap-4 min-h-0">
        {/* 左侧：会议战况 */}
        <div className="w-full md:w-2/3 flex flex-col gap-4">
          <div className="card-pixel flex flex-col gap-2 shrink-0">
            <h3 className="font-pixel text-[#3E2723] mb-2">会议局势 (100% 获胜, 0% 失败)</h3>
            <div className="h-8 border-2 border-[#5D4037] bg-[#FFE0B2] relative rounded-full overflow-hidden">
              <div 
                className={`h-full absolute left-0 top-0 transition-all duration-500 ${progress > 70 ? 'bg-[#4CAF50]' : progress < 30 ? 'bg-[#D32F2F]' : 'bg-[#FFB300]'}`}
                style={{ width: `${progress}%` }}
              ></div>
              <div className="absolute inset-0 flex items-center justify-center font-pixel text-[#3E2723] font-bold mix-blend-color-burn">
                {progress}%
              </div>
            </div>
          </div>

          <div className="card-pixel flex-1 overflow-y-auto min-h-[200px]" ref={scrollRef}>
            <div className="flex flex-col gap-2 font-terminal">
              {logs.map((log, idx) => (
                <div key={idx} className={`p-2 border-l-[4px] font-bold ${log.includes('[对手') ? 'border-[#D32F2F] text-[#C62828] bg-[#FFCDD2]/30' : log.includes('胜利') ? 'border-[#4CAF50] text-[#2E7D32] bg-[#C8E6C9]/30' : log.includes('失败') ? 'border-[#D32F2F] text-[#C62828] bg-[#FFCDD2]/30' : 'border-[#8B5A2B] text-[#3E2723] bg-[#FFE0B2]/30 whitespace-pre-line'}`}>
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 右侧：卡牌库 */}
        <div className="w-full md:w-1/3 card-pixel flex flex-col gap-4 overflow-y-auto min-h-[400px]">
          <h3 className="font-pixel text-[#8B5A2B] border-b-[4px] border-[#5D4037]/20 pb-2">你的发言卡牌</h3>
          
          {gameOver ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-6">
              <div className={`text-2xl font-pixel ${gameOver === 'win' ? 'text-[#4CAF50]' : 'text-[#D32F2F]'}`}>
                {gameOver === 'win' ? '会议成功' : '答辩失败'}
              </div>
              <button className="btn-pixel" onClick={() => navigate('/')}>离开会议室</button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="text-xs font-terminal text-textMuted mb-2 border-b border-textMuted/30 pb-2">
                机制提示：<br/>
                【理性类】克制【权力类】<br/>
                【权力类】克制【感性类】<br/>
                【感性类】克制【理性类】<br/>
                克制方效果提升50%，被克制方效果降低50%。
              </div>
              {CARDS.map(card => {
                let colorClass = 'border-[#5D4037] hover:bg-[#8B5A2B]/20 text-[#8B5A2B]';
                if (card.category === 'RATIONAL') colorClass = 'border-[#29B6F6] hover:bg-[#29B6F6]/20 text-[#0277BD]';
                if (card.category === 'POWER') colorClass = 'border-[#D32F2F] hover:bg-[#D32F2F]/20 text-[#C62828]';
                if (card.category === 'EMOTIONAL') colorClass = 'border-[#FFB300] hover:bg-[#FFB300]/20 text-[#F57F17]';

                return (
                  <button 
                    key={card.id} 
                    disabled={isNpcTurn}
                    onClick={() => handleCardUse(card)}
                    className={`border-[3px] p-3 text-left transition-all rounded bg-[#FFF8E7] ${isNpcTurn ? 'opacity-50 cursor-not-allowed border-[#795548] bg-[#EFEBE9]' : colorClass}`}
                  >
                    <div className="flex justify-between font-pixel text-[#3E2723] mb-1">
                      <span>{card.name}</span>
                      <span className={colorClass.split(' ')[2]}>{CARD_CATEGORIES[card.category as keyof typeof CARD_CATEGORIES]} {card.power}</span>
                    </div>
                    <div className="font-terminal text-xs text-[#795548] font-bold">{card.desc}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}