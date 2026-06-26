import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { sendStreamRequest } from '../lib/sse';
import { useGameStore } from '../store';
import { supabase } from '../db/supabase';
import { TutorialModal } from '../components/TutorialModal';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export default function Dialog() {
  const { npcId } = useParams();
  const navigate = useNavigate();
  const { character, setCharacter } = useGameStore();
  
  const affinity = character?.npc_affinities?.[npcId || ''] ?? 60;

  // 生成职位压制的提示词
  const getPositionContext = (playerLevel: number, npcRole: string) => {
    // 导师不受职位影响
    if (npcRole === '导师') return "你是导师，无论玩家职位多高，你依然保持传道受业解惑的前辈态度，但会给CEO以平等的尊重。";
    
    // 如果玩家是高管（总监及以上，level >= 4）
    if (playerLevel >= 4) {
      if (['市长', '政府人员', '监管局'].includes(npcRole)) {
        return "玩家是企业高管，你是政府人员。表面上客气寒暄，实质上打太极，强调企业对社会的贡献和合规性。";
      }
      if (['竞争对手'].includes(npcRole)) {
        return "玩家是企业高管，你是竞争对手高管。表面上商业互吹，实际上阴阳怪气，时刻在刺探玩家的情报。";
      }
      // 其他普通同事/下属
      return "玩家是你的顶头上司或公司高管！你必须表现出绝对的表面尊敬、服从和顺从，称呼要用敬语（如'您'、'X总'）。";
    }
    
    // 默认普通同事
    return "你和玩家是平级或者稍有上下的普通同事关系，态度自然，不需要过度恭维。";
  };

  // 导师拆解项目逻辑
  useEffect(() => {
    const breakdownProject = async () => {
      if (character && npcId === '导师' && character.current_project && !character.current_project.is_broken_down) {
        const project = character.current_project;
        project.is_broken_down = true;
        const newTasks = project.tasks.map((t: any) => ({ ...t, completed: false }));
        
        try {
          const { data, error } = await supabase
            .from('characters')
            .update({ 
              current_project: project,
              game_tasks: newTasks
            })
            .eq('id', character.id)
            .select()
            .single();
          if (data) setCharacter(data);
        } catch (e) {
          console.error(e);
        }
      }
    };
    breakdownProject();
  }, [character, npcId, setCharacter]);

  const [messages, setMessages] = useState<{role: string, content: string}[]>(() => {
    const npcRole = npcId === '导师' ? '导师' : (character?.npc_roles?.[npcId || ''] || '同事');
    const positionContext = getPositionContext(character?.level || 1, npcRole);

    let systemPrompt = `你现在是《AI职场模拟游戏》中的NPC。你在${character?.industry}行业工作，你的名字/身份是：${npcId}，角色类型：${npcRole}。
正在和你对话的玩家叫${character?.name}，职位是【${character?.start_level}】。

【职位关系设定】：
${positionContext}

请根据你的身份和以上职场关系来调整说话的语气，回复要简短，符合职场语境，不要长篇大论。
`;
    let firstMessage = `你好！`;

    if (npcId === '导师') {
      if (character?.current_project && !character.current_project.is_broken_down) {
        firstMessage = `你好，关于【${character.current_project.title}】项目，我已经帮你把任务拆解好了，去你的任务列表里看看吧。里面有很多事情，你需要自己判断先做哪些。有不确定的可以再来问我。`;
      } else {
        firstMessage = `你好，我是你的导师。今天感觉怎么样？`;
      }
    }

    if (character?.active_event) {
      systemPrompt += `\n目前公司发生了一个突发事件：[${character.active_event.title}] - ${character.active_event.description}。如果玩家询问，请以你的身份给出职场建议或你的看法。`;
    }

    // 加入当前任务优先级的上下文
    const activeTasks = character?.game_tasks?.filter(t => !t.completed) || [];
    if (activeTasks.length > 0 && npcId !== '导师') {
      systemPrompt += `\n玩家当前未完成的任务有：\n`;
      activeTasks.forEach((t, i) => {
        systemPrompt += `${i+1}. ${t.name} (隐藏属性：${t.is_priority ? '高优先级' : '普通'})\n`;
      });
      
      systemPrompt += `\n【重要！必读规则：好感度与忠诚度背叛】
当前你对玩家的好感度是：${affinity}/100。
无论你表面上对玩家多么尊敬（即便玩家是CEO），只要好感度不够，你就会在暗地里使坏！
- 如果好感度 < 60：表面恭维，但故意给玩家错误的高优先级任务（把普通的说成高优，高优的说成普通），或者提供虚假信息误导他。
- 如果好感度 = 60：打太极、绕弯子，坚决不透露任何有用的线索。
- 如果 60 < 好感度 < 80：稍微绕个弯子，给一点模糊的暗示。
- 如果好感度 >= 80：真正忠诚，直接明确且友善（或根据性格）地告诉玩家哪个任务是高优先级。
请严格遵守上述好感度规则进行回复。

请在你的回复末尾，根据玩家刚才的发言态度，以严格的格式输出好感度的变化（如无变化则为0）。
格式必须为：[AFFINITY_+2] 或 [AFFINITY_-3] 或 [AFFINITY_0]。不要用其他格式！`;
    }

    const history = character?.npc_conversations?.[npcId || ''] || [];
    
    return [
      { role: 'system', content: systemPrompt },
      ...(history.length > 0 ? history : [{ role: 'assistant', content: firstMessage }])
    ];
  });
  
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [activeTutorial, setActiveTutorial] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeTasks = character?.game_tasks?.filter(t => !t.completed && (!t.hide_until_day || character.project_day >= t.hide_until_day)) || [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  });

  useEffect(() => {
    if (!character) return;
    const t = character.tutorials || {};
    if (!t['dialog_intro']) {
      setActiveTutorial('dialog_intro');
    }
  }, [character]);

  const handleCloseTutorial = async () => {
    if (!character) return;
    const newT = { ...(character.tutorials || {}), 'dialog_intro': true };
    setActiveTutorial(null);
    try {
      const { data } = await supabase.from('characters').update({ tutorials: newT }).eq('id', character.id).select().single();
      if (data) setCharacter(data);
    } catch(e) {
      console.error(e);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isStreaming) return;

    const userMessage = { role: 'user', content: inputValue.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputValue('');
    setIsStreaming(true);
    
    // Add empty assistant message to append to
    setMessages([...newMessages, { role: 'assistant', content: '' }]);
    
    abortRef.current = new AbortController();

    let fullResponse = '';

    const targetNpc = npcId || "未知NPC";
    const npcRole = (character?.npc_roles && character?.npc_roles[targetNpc]) || "同事";
    let systemPrompt = `你扮演 ${targetNpc}，职位/角色是：${npcRole}。你的好感度目前是 ${affinity}（满分100）。
    玩家现在是 ${character?.start_level} (${character?.function} - ${character?.industry})。`;

    if (npcRole === "摸鱼达人") {
      systemPrompt += `\n你是一个摸鱼达人，平时不喜欢干正事，就喜欢聊八卦、点下午茶。如果你好感度高，你可能会悄悄告诉玩家哪位领导今天心情不好，或者哪个任务其实是个坑。`;
    } else if (npcRole === "加班狂魔") {
      systemPrompt += `\n你是一个加班狂魔，每天干劲满满，甚至有点卷。你说话通常很干练、充满鸡血。如果你好感度高，你会非常乐意帮助玩家分析任务的轻重缓急，或者督促玩家跟你一起加班。`;
    } else if (npcRole === "行政大姐") {
      systemPrompt += `\n你是公司的行政大姐，掌握着全公司的吃喝拉撒和八卦动向。如果你好感度高，你会偷偷塞给玩家一些办公用品，或者暗示玩家一些公司的人事变动传闻。`;
    } else if (npcRole === "八卦王") {
      systemPrompt += `\n你是部门的八卦王。你的对话总是充满惊叹号和神秘感，经常凑近了跟人说小道消息。你的消息不一定完全准确，但绝对劲爆。`;
    } else if (npcRole === "职场小白") {
      systemPrompt += `\n你是一个刚入职的萌新。经常问一些愚蠢的问题，非常崇拜有经验的前辈。如果你好感度高，你可能会不经意间透露出一些你在复印机旁听到的高层对话，但你自己都不知道那意味着什么。`;
    }

    systemPrompt += `\n请在回复的结尾，必须包含好感度变化标记，如：[AFFINITY_+5] 或 [AFFINITY_-2] 等。如果好感不变，则不输出标记。`;

    const apiMessages = [
      { role: 'user', content: systemPrompt },
      { role: 'assistant', content: "收到，我会完美扮演这个角色。" },
      ...newMessages.map(m => ({role: m.role, content: m.content}))
    ];

    await sendStreamRequest({
      functionUrl: `${supabaseUrl}/functions/v1/wenxin-text-generation`,
      requestBody: {
        messages: apiMessages,
      },
      supabaseAnonKey,
      onData: (data) => {
        if (data === "[DONE]") return;
        try {
          const parsed = JSON.parse(data);
          const chunk = parsed.choices?.[0]?.delta?.content ?? "";
          fullResponse += chunk;
          
          // 实时展示时，把后缀过滤掉，以免玩家看到 [AFFINITY_+2]
          const displayResponse = fullResponse.replace(/\[AFFINITY_[+-]?\d+\]/g, '');

          setMessages(prev => {
            const last = prev[prev.length - 1];
            return [
              ...prev.slice(0, -1),
              { ...last, content: displayResponse }
            ];
          });
        } catch {
          // parse error skip
        }
      },
      onComplete: async () => {
        setIsStreaming(false);
        if (!character || !npcId) return;

        // 解析并更新好感度
        let newAffinity = affinity;
        const affinityMatch = fullResponse.match(/\[AFFINITY_([+-]?\d+)\]/);
        if (affinityMatch) {
          const change = parseInt(affinityMatch[1], 10);
          newAffinity = Math.max(0, Math.min(100, affinity + change));
        }

        // 去掉标签的完整内容作为存入数据库的记录
        const finalContent = fullResponse.replace(/\[AFFINITY_[+-]?\d+\]/g, '').trim();

        // 截取最后 50 条消息（除掉 System 提示词）
        let historyToSave = [...newMessages, { role: 'assistant', content: finalContent }].filter(m => m.role !== 'system');
        if (historyToSave.length > 50) {
          historyToSave = historyToSave.slice(historyToSave.length - 50);
        }

        const newConversations = {
          ...(character.npc_conversations || {}),
          [npcId]: historyToSave
        };

        const newTalkedToday = [...new Set([...(character.talked_today || []), npcId])];
        const newAffinities = {
          ...(character.npc_affinities || {}),
          [npcId]: npcId === '导师' ? 60 : newAffinity
        };

        try {
          const { data } = await supabase
            .from('characters')
            .update({ 
              npc_conversations: newConversations,
              talked_today: newTalkedToday,
              npc_affinities: newAffinities
            })
            .eq('id', character.id)
            .select()
            .single();
          if (data) setCharacter(data);
        } catch(e) {
          console.error(e);
        }
      },
      onError: (error) => {
        console.error("Stream error:", error);
        setIsStreaming(false);
      },
      signal: abortRef.current.signal,
    });
  };

  const handleAbort = () => {
    abortRef.current?.abort();
  };

  const displayMessages = messages.filter(m => m.role !== 'system');

  const npcRole = npcId === '导师' ? '导师' : (character?.npc_roles?.[npcId || ''] || '同事');

  // 根据角色类型返回头像表情
  const getAvatarFace = (role: string) => {
    if (role === '导师') return '(⌐■_■)';
    if (['市长', '政府人员', '监管局'].includes(role)) return '(ง •̀_•́)ง';
    if (role === '竞争对手') return '(¬‿¬)';
    return '(・∀・)';
  };

  return (
    <div className="h-full w-full p-4 flex flex-col max-w-4xl mx-auto relative">
      {activeTutorial === 'dialog_intro' && (
        <TutorialModal 
          title="新手指南：沟通与好感" 
          content={<p>在职场中，找同事聊天也是一门学问：<br/><br/>- <b>投其所好</b>：尽量顺着同事的性格和利益诉求回答，好感度升得更快。<br/>- <b>虚假情报</b>：小心那些好感度不到60的同事，他们可能会给你错误的任务优先级建议甚至故意误导你！<br/>- <b>快捷提问</b>：当你点击输入框时，会出现当前的活跃任务按钮。点击即可一键发送任务名称，向同事请教或吐槽，能帮你迅速摸清任务底细！</p>}
          onClose={handleCloseTutorial}
        />
      )}

      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#8B5A2B] border-[3px] border-[#5D4037] flex items-center justify-center text-white text-xl font-bold rounded shadow-sm">
            {getAvatarFace(npcRole)}
          </div>
          <div>
            <h2 className="text-2xl text-[#8B5A2B] font-pixel text-glow">💬 办公室闲聊</h2>
            <p className="text-sm font-terminal text-[#795548] font-bold mt-1">
              正在和 {npcId} ({npcRole}) 聊天 | 当前好感度: {affinity}/100
            </p>
          </div>
        </div>
        <button className="btn-pixel" onClick={() => navigate('/')}>返回工位</button>
      </div>

      <div className="card-pixel flex-1 flex flex-col overflow-hidden mb-4 relative bg-[#FFF8E7] border-[4px] border-[#5D4037]">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 z-10">
          {displayMessages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-3 font-terminal text-lg border-[3px] rounded shadow-sm ${msg.role === 'user' ? 'border-[#4CAF50] text-[#2E7D32] bg-[#E8F5E9]' : 'border-[#8B5A2B] text-[#3E2723] bg-[#FFE0B2]'}`}>
                {msg.role === 'assistant' && <div className="text-xs font-pixel mb-1 text-[#8B5A2B]">{npcId === '导师' ? '导师' : npcId}</div>}
                {msg.role === 'user' && <div className="text-xs font-pixel mb-1 text-[#4CAF50] text-right">{character?.name}</div>}
                <div className="whitespace-pre-wrap font-bold">{msg.content}{isStreaming && idx === displayMessages.length - 1 && <span className="animate-pulse">_</span>}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {(isInputFocused || inputValue) && activeTasks.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2 items-center">
            <span className="text-[#8B5A2B] text-xs self-center whitespace-nowrap font-bold">快捷提及任务:</span>
            {activeTasks.map(t => (
              <button 
                key={t.id} 
                className="px-2 py-1 bg-[#FFE0B2] text-[#3E2723] border border-[#5D4037] text-xs whitespace-nowrap hover:bg-[#FFB300] hover:text-[#3E2723] transition-colors rounded shadow-sm font-bold"
                onMouseDown={(e) => {
                  e.preventDefault(); // 防止 input 失去焦点
                  setInputValue(prev => prev + (prev ? ' ' : '') + `关于任务【${t.name}】`);
                }}
              >
                {t.name}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-4">
          <input 
            type="text" 
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
            placeholder="输入你的回复..."
            disabled={isStreaming}
            className="flex-1 bg-[#FFF3E0] border-[4px] border-[#5D4037] text-[#3E2723] p-3 font-terminal text-xl outline-none focus:border-[#4CAF50] disabled:opacity-50 rounded font-bold"
          />
          {isStreaming ? (
            <button className="btn-pixel !bg-[#D32F2F] !text-white" onClick={handleAbort}>中断</button>
          ) : (
            <button className="btn-pixel-accent px-8" onClick={handleSend}>发送</button>
          )}
        </div>
      </div>
    </div>
  );
}
