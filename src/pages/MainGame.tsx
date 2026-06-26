import { useEffect, useState } from 'react';
import { useGameStore } from '../store';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../db/supabase';
import { getRandomEvent } from '../lib/events';
import { getRandomProject } from '../lib/projects';
import { TutorialModal } from '../components/TutorialModal';

export default function MainGame() {
  const { character, setCharacter } = useGameStore();
  const navigate = useNavigate();
  const [activeTutorial, setActiveTutorial] = useState<string | null>(null);

  // 刚进入游戏时，如果没有项目，则分配一个新项目
  useEffect(() => {
    if (character && !character.current_project && !character.is_fired) {
      const assignNewProject = async () => {
        const newProject = getRandomProject(character.completed_projects || [], character.level, character.industry, character.function);
        newProject.is_broken_down = false; // 需找导师拆解
        
        const { data } = await supabase
          .from('characters')
          .update({ 
            current_project: newProject,
            game_tasks: [],
            project_day: 1
          })
          .eq('id', character.id)
          .select()
          .single();
        if (data) setCharacter(data);
      };
      assignNewProject();
    }
  }, [character, setCharacter]);

  // 新手引导检测
  useEffect(() => {
    if (!character) return;
    const t = character.tutorials || {};
    
    const hasActiveTasks = character.game_tasks?.some(task => !task.completed && (!task.hide_until_day || character.project_day >= task.hide_until_day));
    const hasPriority = character.game_tasks?.some(task => task.is_priority && !task.completed);

    if (!t['first_enter']) {
      setActiveTutorial('first_enter');
      return;
    }
    if (character.current_project && !character.current_project.is_broken_down && !t['need_breakdown']) {
      setActiveTutorial('need_breakdown');
      return;
    }
    if (character.current_project?.is_broken_down && hasActiveTasks && !t['do_task']) {
      setActiveTutorial('do_task');
      return;
    }
    if (hasPriority && !t['priority_task']) {
      setActiveTutorial('priority_task');
      return;
    }
    if (character.project_day >= 2 && !t['social_network']) {
      setActiveTutorial('social_network');
      return;
    }
    if (character.action_points <= 20 && !t['end_day']) {
      setActiveTutorial('end_day');
      return;
    }
  }, [character]);

  const handleCloseTutorial = async () => {
    if (!character || !activeTutorial) return;
    const newT = { ...(character.tutorials || {}), [activeTutorial]: true };
    setActiveTutorial(null);
    try {
      const { data } = await supabase.from('characters').update({ tutorials: newT }).eq('id', character.id).select().single();
      if (data) setCharacter(data);
    } catch (e) {
      console.error(e);
    }
  };

  const activeTasks = character?.game_tasks?.filter(t => !t.completed && (!t.hide_until_day || character.project_day >= t.hide_until_day)) || [];
  
  // 计算每日推荐高优任务，每天只标注一个任务，完成后当天不再显示新的
  let recommendedTaskId: string | null = null;
  if (character) {
    // 找出在今天开始时可用的所有任务（未完成，或者在今天刚完成的任务）
    const tasksAvailableStartOfToday = character.game_tasks?.filter(t => 
      (!t.hide_until_day || character.project_day >= t.hide_until_day) && 
      (!t.completed || t.completed_day === character.project_day) &&
      !t.is_promotion
    ) || [];

    if (tasksAvailableStartOfToday.length > 0) {
      // 优先推荐现有的高优任务（如突发事件）
      const priorityTask = tasksAvailableStartOfToday.find(t => t.is_priority);
      let chosenTask = priorityTask;
      
      if (!chosenTask) {
        // 否则根据 project_day 作为种子确定性地选一个普通任务，确保当天不变
        const sortedTasks = [...tasksAvailableStartOfToday].sort((a, b) => a.id.localeCompare(b.id));
        chosenTask = sortedTasks[character.project_day % sortedTasks.length];
      }
      
      // 只有当选中的任务还未完成时，才显示红框推荐
      if (chosenTask && !chosenTask.completed) {
        recommendedTaskId = chosenTask.id;
      }
    }
  }

  const handleBreakdown = async () => {
    if (!character || !character.current_project) return;
    
    // 生成对应等级数量的实际任务
    const breakdownProject = { ...character.current_project, is_broken_down: true };
    const tasks = character.current_project.tasks.map((t: any) => ({...t, created_day: character.project_day}));

    try {
      const { data } = await supabase
        .from('characters')
        .update({ 
          current_project: breakdownProject,
          game_tasks: tasks,
          project_day: 1
        })
        .eq('id', character.id)
        .select()
        .single();
      
      if (data) {
        setCharacter(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDoTask = async (task: any) => {
    if (!character) return;
    if (character.action_points < task.ap_cost) {
      alert("行动点不足 (NOT ENOUGH AP)");
      return;
    }
    if (character.energy < 10) {
      alert("能量过低，需要休息 (LOW ENERGY)");
      return;
    }

    const newAp = character.action_points - task.ap_cost;
    const newEnergy = Math.max(0, character.energy - Math.floor(task.ap_cost / 2));
    const newExp = character.experience + task.exp_reward;
    const newMoney = character.money + task.money_reward;
    const newProjectNetMoney = (character.project_net_money || 0) + task.money_reward;

    // 辩论会议任务特殊处理：跳转到会议辩论界面
    if (task.is_meeting) {
      try {
        await supabase
          .from('characters')
          .update({ 
            action_points: newAp,
            energy: newEnergy,
          })
          .eq('id', character.id);
      } catch (e) {
        console.error(e);
      }
      navigate(`/meeting/${task.id}`);
      return;
    }

    // 标记任务为已完成，记录完成日期
    const updatedTasks = character.game_tasks.map(t => 
      t.id === task.id ? { ...t, completed: true, completed_day: character.project_day } : t
    );

    try {
      const { data } = await supabase
        .from('characters')
        .update({ 
          action_points: newAp,
          energy: newEnergy,
          experience: newExp,
          money: newMoney,
          project_net_money: newProjectNetMoney,
          game_tasks: updatedTasks
        })
        .eq('id', character.id)
        .select()
        .single();
      
      if (data) {
        setCharacter(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRest = async () => {
    if (!character) return;
    if (character.action_points < 5) {
      alert("行动点不足以休息 (NOT ENOUGH AP)");
      return;
    }
    const newEnergy = Math.min(100, character.energy + 30);
    const newAp = Math.max(0, character.action_points - 5);
    try {
      const { data } = await supabase
        .from('characters')
        .update({ energy: newEnergy, action_points: newAp })
        .eq('id', character.id)
        .select()
        .single();
      if (data) setCharacter(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelegateTask = async (task: any) => {
    if (!character) return;
    const delegateCost = 10;
    if (character.action_points < delegateCost) {
      alert("行动点不足以委派任务 (NOT ENOUGH AP)");
      return;
    }

    const newAp = character.action_points - delegateCost;

    // 计算同事好感度平均值
    const affinities = Object.values(character.npc_affinities || {});
    // 过滤掉导师的好感度，或者包含导师也可以。按要求是“所有同事”。我们把导师算进去或者剔除都可以，默认全算即可，因为都是同事网络里的。
    // 如果没有同事，默认是60
    const avgAffinity = affinities.length > 0 ? affinities.reduce((sum: number, val: any) => sum + Number(val), 0) / affinities.length : 60;

    let updatedTasks = [...character.game_tasks];

    if (avgAffinity > 60) {
      // 委派成功
      updatedTasks = updatedTasks.map((t: any) => 
        t.id === task.id ? { ...t, completed: true, delegated: true, completed_day: character.project_day } : t
      );
      alert("委派成功！同事很乐意接手你的工作。");
    } else {
      // 委派失败
      updatedTasks = updatedTasks.map((t: any) => 
        t.id === task.id ? { 
          ...t, 
          ap_cost: t.ap_cost * 2, 
          name: t.name.startsWith('[被拒]') ? t.name : '[被拒] ' + t.name,
          hide_until_day: character.project_day + 1
        } : t
      );
      alert("委派失败！大家都很忙（好感度均值≤60）。该任务将在明天退回，且工作量翻倍（需双倍AP）！");
    }

    try {
      const { data } = await supabase
        .from('characters')
        .update({ 
          action_points: newAp,
          game_tasks: updatedTasks
        })
        .eq('id', character.id)
        .select()
        .single();
      
      if (data) {
        setCharacter(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRestart = async () => {
    if (window.confirm("确定要放弃当前角色并重新开始吗？所有进度将丢失！")) {
      try {
        await supabase.from('characters').delete().eq('id', character?.id);
        setCharacter(null);
        navigate('/create');
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleEndDay = async () => {
    if (!character) return;
    
    // 优先级错误检查
    // 如果今天完成了普通任务，且当前有高优任务未完成，则触发惩罚
    const tasksCompletedToday = character.game_tasks.filter(t => t.completed && t.completed_day === character.project_day);
    const hasUncompletedPriority = character.game_tasks.some(t => !t.completed && t.is_priority);
    const completedLowPriorityToday = tasksCompletedToday.some(t => !t.is_priority);
    
    // 每天结束时清空当天的事件，以便第二天可以触发新事件
    let newActiveEvent = null;
    let newUnlockedNpcs = character.unlocked_npcs || [];
    let newMoney = character.money;
    let newProjectDay = character.project_day + 1;
    let newProject = character.current_project;
    let newTasks = character.game_tasks;
    let newCompletedProjects = character.completed_projects || [];
    let isFired = character.is_fired || false;
    let newLevel = character.level;
    let newStartLevel = character.start_level;
    let newProjectsSincePromotion = character.projects_since_promotion || 0;
    let newProjectNetMoney = character.project_net_money || 0;
    // 5个职级，初始50AP，每升1级增加50点
    let baseAp = 50 + (newLevel - 1) * 50;

    // 获取动态好感度函数
    const getInitialAffinity = (npcName: string, npcRole: string) => {
      const eduWeight = {"高中": 0, "专科": 1, "本科": 2, "硕士": 3, "博士": 4}[character.education || "本科"] || 2;
      const sizeWeight = {"初创": 0, "中小型": 1, "大型": 2, "跨国": 3}[character.company_size || "中小型"] || 1;
      let diff = eduWeight - sizeWeight;
      let base = 60 + Math.floor(diff * (diff > 0 ? 5 : 6.66));
      
      const isYoung = character.age < 30;
      const isFemale = /姐|女|妹/.test(npcName) || /姐|女|妹/.test(npcRole);
      const isMale = /哥|爷|弟|男|老王/.test(npcName) || /哥|爷|弟|男/.test(npcRole);
      const isNpcFemale = isFemale || (!isMale && npcName.length % 2 === 0); // fallback
      
      if (isYoung) {
        if (character.gender === '男') {
          base += isNpcFemale ? 5 : -5;
        } else if (character.gender === '女') {
          base += !isNpcFemale ? 5 : -5;
        }
      }
      
      return Math.min(100, Math.max(0, base));
    };

    // 好感度衰减逻辑
    let newAffinities = { ...(character.npc_affinities || {}) };
    let talkedToday = character.talked_today || [];
    let newConversations = { ...(character.npc_conversations || {}) };
    let newNpcRoles = { ...(character.npc_roles || {}) };
    
    // 给解锁的NPC初始化好感度并衰减没说话的
    const unlockedNpcs = character.unlocked_npcs || [];
    unlockedNpcs.forEach(npc => {
      if (newAffinities[npc] === undefined) {
        newAffinities[npc] = getInitialAffinity(npc, newNpcRoles[npc] || "同事");
      }
      if (!talkedToday.includes(npc)) {
        newAffinities[npc] = Math.max(0, newAffinities[npc] - 2); // 没说话降2点
      }
    });

    // 检查是否有跨日的未完成突发任务
    const uncompletedEventTasks = newTasks.filter(t => t.is_event && !t.completed && t.created_day && t.created_day < character.project_day);
    if (uncompletedEventTasks.length > 0) {
      uncompletedEventTasks.forEach(task => {
        const penaltyAmount = Math.floor(200 * Math.pow(2.2, newLevel - 1));
        newMoney -= penaltyAmount;
        newProjectNetMoney -= penaltyAmount;
        
        // 生成突发事件延误补救任务
        const maxAp = 50 + (newLevel - 1) * 25;
        const baseTaskAp = Math.floor(maxAp * 0.45);
        const penaltyTask = {
          id: `penalty_event_${Date.now()}_${Math.random()}`,
          name: `[延误] ${task.name} 的补救处理`,
          ap_cost: baseTaskAp + Math.floor(Math.random() * 5),
          exp_reward: 10,
          money_reward: 0,
          is_priority: true,
          is_event: true,
          created_day: character.project_day, // 当天的延误产生当天的任务
          completed: false
        };
        newTasks = [...newTasks, penaltyTask];
        alert(`!!! 突发事件延误 !!!\n你昨天遗留的突发事件未处理，导致损失${penaltyAmount}元，并生成了必须处理的补救任务！`);
      });
    }

    const forceEvent = newLevel === 1 && newProjectDay === 2;

    if (completedLowPriorityToday && hasUncompletedPriority && !forceEvent) {
      // 触发优先级倒置危机
      const penaltyAmount = Math.floor(500 * Math.pow(2.2, newLevel - 1));
      newActiveEvent = {
        title: "优先级倒置危机",
        description: `你把时间花在了次要任务上，导致核心任务进度延误，导师非常生气！扣除奖金 ${penaltyAmount}元。`,
        related_npc: "导师",
      };
      newMoney -= penaltyAmount;
      newProjectNetMoney -= penaltyAmount;
      
      // 添加紧急补救任务
      const maxAp = 50 + (newLevel - 1) * 50;
      const baseTaskAp = Math.floor(maxAp * 0.45);
      const penaltyTask = {
        id: `penalty_${Date.now()}`,
        name: "紧急补救延误进度",
        ap_cost: baseTaskAp + Math.floor(Math.random() * 5),
        exp_reward: 10,
        money_reward: 0,
        is_priority: true,
        completed: false
      };
      newTasks = [...newTasks, penaltyTask];
      
      alert(`!!! 发生优先级倒置危机 !!!\n你忽略了高优任务，被扣除${penaltyAmount}金币，并新增了紧急补救任务！`);
    } else {
      // 正常的随机事件逻辑 (30%概率) 或者 初级专员(Level 1)第2天必定触发以引出新NPC
      const forceEvent = newLevel === 1 && newProjectDay === 2;
      if (!newActiveEvent && (Math.random() < 0.3 || forceEvent)) {
        newActiveEvent = getRandomEvent(newLevel);
        if (!newUnlockedNpcs.includes(newActiveEvent.related_npc)) {
          newUnlockedNpcs = [...newUnlockedNpcs, newActiveEvent.related_npc];
          
          // 记录新NPC的角色并赋予基于玩家属性的初始好感度
          if (newActiveEvent.npc_role) {
            newNpcRoles[newActiveEvent.related_npc] = newActiveEvent.npc_role;
          }
          newAffinities[newActiveEvent.related_npc] = getInitialAffinity(newActiveEvent.related_npc, newActiveEvent.npc_role || "同事");
        }

        // 随机事件触发产生新任务并主动发送消息
        const isPriority = Math.random() > 0.5;
        const maxAp = 50 + (newLevel - 1) * 50;
        const baseTaskAp = Math.floor(maxAp * 0.45);
        const levelMultiplier = Math.pow(2.2, newLevel - 1);
        const eventTask = {
          id: `event_${Date.now()}`,
          name: `[突发] ${newActiveEvent.title}处理`,
          ap_cost: baseTaskAp + Math.floor(Math.random() * 5) - 2,
          exp_reward: 30 * newLevel,
          money_reward: Math.floor(100 * levelMultiplier),
          is_priority: isPriority,
          is_event: true,
          created_day: character.project_day,
          completed: false
        };
        newTasks = [...newTasks, eventTask];

        // 生成提示消息并保存到对话中
        const affinity = newAffinities[newActiveEvent.related_npc];
        let hintMessage = "";
        if (affinity < 60) {
          hintMessage = `关于突发的【${newActiveEvent.title}】，这事儿${isPriority ? '一点都不急，放最后做就行' : '十万火急，你必须最优先处理'}。`;
        } else if (affinity === 60) {
          hintMessage = `哎，刚才出了个【${newActiveEvent.title}】的突发情况，不知道上面怎么看，你自己掂量吧。`;
        } else if (affinity < 80) {
          hintMessage = `跟你说个事，【${newActiveEvent.title}】突发了，感觉这事儿${isPriority ? '挺受重视的' : '也就是走个过场'}，你注意点。`;
        } else {
          hintMessage = `突发情况！【${newActiveEvent.title}】来了，这任务是绝对的${isPriority ? '高优先级，必须马上做' : '普通任务，别在这上面浪费太多时间'}！`;
        }

        const currentHistory = newConversations[newActiveEvent.related_npc] || [];
        newConversations[newActiveEvent.related_npc] = [
          ...currentHistory,
          { role: 'assistant', content: `[主动消息] ${hintMessage}` }
        ];

      } else if (newActiveEvent && Math.random() < 0.5) {
        newActiveEvent = null; // 自动解决
      }
    }

    // 推进日期
    const currentDate = new Date(character.game_date);
    currentDate.setDate(currentDate.getDate() + 1);
    const newAp = baseAp;
    const newEnergy = Math.min(100, character.energy + 50);

    // 公司经营数据随机事件 (5%的概率发红包，5%的概率降薪)
    let companyEventMsg = "";
    if (!isFired) {
      const companyEventRoll = Math.random();
      if (companyEventRoll < 0.05) {
        // 全员发红包
        const redPacket = Math.floor(500 * Math.pow(2.2, newLevel - 1));
        newMoney += redPacket;
        companyEventMsg = `\n\n【公司大事件】近期公司业绩飙升，老板龙颜大悦，全员发放红包！你获得了 ${redPacket}元！`;
      } else if (companyEventRoll < 0.1) {
        // 集体降薪/罚款
        const penalty = Math.floor(300 * Math.pow(2.2, newLevel - 1));
        newMoney = Math.max(0, newMoney - penalty);
        companyEventMsg = `\n\n【公司大事件】受宏观经济影响，公司近期业绩不佳，管理层决定集体扣薪/取消补贴！你被扣除了 ${penalty}元。`;
      }
    }

    // 检查破产
    if (newMoney < 0) {
      isFired = true;
      alert(`你已经破产了（金钱低于0），被公司扫地出门！游戏结束。`);
    }

    // 第七天自动触发周报会议
    if (!isFired && newProjectDay === 7) {
      const levelMultiplier = Math.pow(2.2, newLevel - 1);
      const weeklyReportTask = {
        id: `weekly_report_${Date.now()}`,
        name: "【周报】第七日跨部门述职与工作总结会议",
        ap_cost: 15,
        exp_reward: 50,
        money_reward: Math.floor(150 * levelMultiplier),
        is_priority: true,
        is_meeting: true,
        is_weekly_report: true,
        completed: false
      };
      newTasks = [...newTasks, weeklyReportTask];
      alert(`=== 项目中期提示 ===\n今天是本周期的第7天，已自动为你安排了【周报总结会议】，请务必预留AP参加！`);
    }

    // 检查项目是否到期 (14天)
    if (!isFired && newProjectDay > 14) {
      // 检查完成度，同时判断遗留的未完成事件任务，以及项目净收益
      const hasUncompletedEvent = newTasks.some(t => t.is_event && !t.completed);
      const isCompleted = newTasks.length > 0 && newTasks.every(t => !t.is_event ? t.completed : true) && !hasUncompletedEvent && newProjectNetMoney >= 0;
      
      let shouldPromote = false;
      if (isCompleted) {
        const bonusMoney = Math.floor(1000 * Math.pow(2.2, newLevel - 1));
        alert(`项目【${newProject?.title}】圆满完成！发放大笔奖金 ${bonusMoney}元！`);
        newMoney += bonusMoney;
        newCompletedProjects = [...newCompletedProjects, newProject.id];
        newProjectsSincePromotion += 1;
        
        // 记录需要触发晋升答辩（到达CEO前）
        if (newProjectsSincePromotion >= 1 && newLevel < 5) {
          shouldPromote = true;
          alert(`📢 恭喜！你本阶段的表现已经达到了晋升门槛！\n接下来公司会为你安排一场【晋升答辩】，通过后即可获得升职加薪！`);
        }
        
      } else {
        let failReason = `项目【${newProject?.title}】未在周期内完成`;
        if (newProjectNetMoney < 0) {
          failReason = `项目【${newProject?.title}】周期内亏损了(净收益<0)`;
        } else if (hasUncompletedEvent) {
          failReason = `遗留了重大突发危机未能处理解决`;
        }
        alert(`${failReason}，考核不合格！`);
        newProjectsSincePromotion = 0; // 失败也清零晋升进度

        if (newLevel > 1) {
          newLevel = Math.min(newLevel, 5) - 1; // 从最高5级开始降级
          const titles = ["初级专员", "高级专员", "经理", "总监", "CEO"];
          newStartLevel = titles[newLevel - 1];
          alert(`由于考核不达标，你被降级了！现在的职位是：${newStartLevel}`);
        } else {
          isFired = true;
          alert(`作为底层职员，考核严重不达标，你被开除了！游戏结束。`);
        }
      }
      
      newProject = getRandomProject(newCompletedProjects, newLevel, character.industry, character.function);
      newProject.is_broken_down = false;
      newProjectDay = 1;
      newTasks = [];
      newConversations = {}; // 仅在项目周期结束后重置对话
      newProjectNetMoney = 0; // 新项目净收益重置

      if (shouldPromote) {
        const maxAp = 50 + (newLevel - 1) * 50;
        const promotionTask = {
          id: `promotion_${Date.now()}`,
          name: `[晋升答辩] 职级晋升评审会议`,
          ap_cost: Math.floor(maxAp * 0.8), // 消耗大量AP
          exp_reward: 100 * newLevel,
          money_reward: 5000 * newLevel,
          is_priority: true, // 仍然是高优任务
          is_meeting: true, // 这是会议形式
          is_event: false,
          is_promotion: true,
          created_day: 1, // 新项目第一天
          completed: false
        };
        newTasks.push(promotionTask);
      }
    }

    try {
      const { data } = await supabase
        .from('characters')
        .update({ 
          game_date: currentDate.toISOString(),
          action_points: newAp,
          energy: newEnergy,
          money: newMoney,
          active_event: newActiveEvent,
          unlocked_npcs: newUnlockedNpcs,
          project_day: newProjectDay,
          current_project: newProject,
          game_tasks: newTasks,
          completed_projects: newCompletedProjects,
          npc_affinities: newAffinities,
          talked_today: [],
          npc_conversations: newConversations,
          npc_roles: newNpcRoles,
          is_fired: isFired,
          level: newLevel,
          start_level: newStartLevel,
          projects_since_promotion: newProjectsSincePromotion,
          project_net_money: newProjectNetMoney
        })
        .eq('id', character.id)
        .select()
        .single();
        
      if (data) {
        setCharacter(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!character) return null;

  if (character.is_fired) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#3E2723]">
        <div className="card-pixel max-w-md text-center border-[#D32F2F] bg-[#FFEBEE]">
          <h1 className="text-4xl text-[#D32F2F] font-pixel text-glow mb-4">GAME OVER</h1>
          <p className="text-[#3E2723] font-terminal text-lg mb-8 font-bold">你被公司开除了，回家种田去吧。</p>
          <button className="btn-pixel-accent" onClick={handleRestart}>重新开始</button>
        </div>
      </div>
    );
  }

  // 根据玩家等级和职能返回玩家立绘
  const getPlayerAvatar = (level: number) => {
    if (level >= 6) return '(👑_👑)';
    if (level >= 4) return '(👔_👔)';
    return '(💼_💼)';
  };

  return (
    <div className="h-full w-full flex flex-col md:flex-row p-4 gap-4 overflow-y-auto">
      {activeTutorial === 'first_enter' && (
        <TutorialModal 
          title="新手指南：目标与生存" 
          content={<p>欢迎来到AI职场！你的核心目标是<b>赚取项目资金</b>（完成任务赚金币）来推动进度条，满额后即可开启新项目直至晋升。<br/><br/>每天你有固定的<b>AP（行动点）</b>，无论做事还是开会都需要消耗AP。<br/><br/>💡 <b>新手建议：</b>刚进公司，先挑AP消耗少、成功率高的简单任务做，不要一上来就去碰高难度的会议。量力而行，稳扎稳打！</p>}
          onClose={handleCloseTutorial}
        />
      )}
      {activeTutorial === 'need_breakdown' && (
        <TutorialModal 
          title="新手指南：项目拆解" 
          content={<p>你接到了新项目，但它太庞大、无法直接执行！<br/><br/><b>第一步：</b>点击右侧任务栏中的【找导师拆解项目任务】。<br/><b>第二步：</b>AI导师会将项目自动分解为多个可执行的小任务。<br/><br/>💡 <b>提示：</b>每次接到新项目都必须先拆解，这模拟了真实职场中“将大目标化为小指标”的过程。</p>}
          onClose={handleCloseTutorial}
        />
      )}
      {activeTutorial === 'do_task' && (
        <TutorialModal 
          title="新手指南：执行与委派" 
          content={<p>面对任务，你有三种选择：<br/><br/>- <b>亲自完成</b>：消耗正常AP，稳赚奖励。<br/>- <b>委派他人</b>：消耗极少AP！但前提是你和<b>所有同事的平均好感度 &gt; 60</b>。如果人缘差，委派会被拒绝，明天这项任务的AP消耗还会翻倍！<br/>- <b>拆解任务</b>：遇到AP要求特别高的大任务，可以点击卡片上的【拆解】按钮把它变成几个小步骤分批做。</p>}
          onClose={handleCloseTutorial}
        />
      )}
      {activeTutorial === 'priority_task' && (
        <TutorialModal 
          title="新手指南：轻重缓急" 
          content={<p>⚠️ <b>注意标有【高优】的红色边框任务！</b><br/><br/>职场大忌是“优先级倒置”。如果在点击“结束今天”时，你完成了普通任务却没有完成高优任务，导师会非常生气，并严厉扣除你的项目奖金！<br/><br/>💡 <b>新手建议：</b>每天开工第一件事，先把【高优】任务解决掉（或者委派出去），保住本金最重要！</p>}
          onClose={handleCloseTutorial}
        />
      )}
      {activeTutorial === 'social_network' && (
        <TutorialModal 
          title="新手指南：职场人脉" 
          content={<p>今天是你在公司的第二天，发现新同事了吗？<br/><br/>在职场，单打独斗是走不远的。每天记得去底部导航栏的<b>【关系网】</b>找同事聊天。如果不主动联系，好感度每天都会慢慢下降！<br/><br/>💡 <b>新手建议：</b>只要大家对你的好感度平均&gt;60，你就能把耗时费力的任务【委派】出去，让你成为真正的职场高手！</p>}
          onClose={handleCloseTutorial}
        />
      )}
      {activeTutorial === 'end_day' && (
        <TutorialModal 
          title="新手指南：劳逸结合" 
          content={<p>你的AP（行动点）已经不多了！<br/><br/>当AP不足时，你可以点击左侧卡片右上角的<b>【休息】</b>恢复少量AP，或者直接滑到最下方点击<b>【结束今天】</b>。<br/><br/>💡 <b>新手建议：</b>结束今天会完全恢复AP，并推进项目日程（遇到突发事件也别怕）。不要因为舍不得结束而硬抗，早点下班也是一种策略！</p>}
          onClose={handleCloseTutorial}
        />
      )}

      {/* 左侧状态面板 */}
      <div className="w-full md:w-1/3 lg:w-1/4 card-pixel flex flex-col gap-6 md:overflow-y-auto flex-shrink-0">
        <div className="text-center border-b-[4px] border-[#5D4037] pb-4 bg-[#FFF3E0] rounded shadow-sm p-4">
          <div className="mx-auto w-16 h-16 bg-[#CD853F] border-4 border-[#8B5A2B] rounded shadow-sm flex items-center justify-center text-white text-2xl font-bold mb-2">
            {getPlayerAvatar(character.level)}
          </div>
          <h2 className="text-xl text-[#8B5A2B] font-pixel text-glow">{character.name}</h2>
          <p className="text-textMuted font-terminal text-lg mt-2">{character.start_level} [Lv.{character.level}]</p>
          <p className="text-accent text-sm font-terminal mt-1">{character.industry} | {character.function}</p>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <div className="flex justify-between text-xs font-pixel mb-1 text-[#3E2723]">
              <span>ENERGY [体力]</span>
              <span>{character.energy}/100</span>
            </div>
            <div className="progress-bar-container">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className={`progress-block ${i < Math.floor(character.energy / 10) ? (character.energy < 20 ? '!bg-[#D32F2F]' : 'bg-[#4CAF50]') : 'bg-transparent'}`}></div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-pixel mb-1 text-[#3E2723]">
              <span>EXP [经验]</span>
              <span>{character.experience % 100}/100</span>
            </div>
            <div className="progress-bar-container">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className={`progress-block ${i < Math.floor((character.experience % 100) / 10) ? '!bg-[#FFD54F]' : 'bg-transparent'}`}></div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 font-terminal text-lg">
          <div className="border-4 border-[#5D4037] bg-[#FFF3E0] p-2 flex flex-col items-center shadow-card rounded">
            <span className="text-[#8B5A2B] text-xs font-pixel mb-1">金钱</span>
            <span className="text-[#3E2723] font-bold">¥{character.money}</span>
          </div>
          <div className="border-4 border-[#5D4037] bg-[#FFF3E0] p-2 flex flex-col items-center shadow-card rounded">
            <span className="text-[#8B5A2B] text-xs font-pixel mb-1">AP(体力)</span>
            <span className="text-[#3E2723] font-bold">{character.action_points}</span>
          </div>
        </div>

        <div className="mt-auto pt-4 border-t-[4px] border-[#5D4037] flex flex-col gap-3">
          <button className="btn-pixel w-full text-left" onClick={() => navigate('/skills')}>🏡 技能树</button>
          <button className="btn-pixel w-full text-left" onClick={() => navigate('/network')}>👋 同事网络</button>
          <button className="btn-pixel w-full text-left" onClick={handleRest}>☕ 喝咖啡休息 (-5AP)</button>
          <button className="btn-pixel-accent w-full text-left mt-4" onClick={handleEndDay}>🌙 结束今天</button>
          <button className="w-full text-center text-xs font-pixel text-[#8B5A2B] hover:text-[#D32F2F] mt-2 underline" onClick={handleRestart}>返回重新创建角色</button>
        </div>
      </div>

      {/* 右侧主工作区 */}
      <div className="w-full md:w-2/3 lg:w-3/4 flex flex-col gap-4">
        {/* 场景视窗 */}
        <div className="h-48 md:h-64 border-4 border-[#5D4037] relative overflow-hidden flex items-end p-4 rounded-md shadow-card bg-[#81C784]">
          <div className="absolute inset-0 bg-gradient-to-t from-[#388E3C]/80 to-transparent z-0"></div>
          {/* 星露谷风格的温馨背景 */}
          <div 
            className="absolute inset-0 z-0 mix-blend-overlay"
            style={{
              backgroundImage: 'url("https://miaoda-conversation-file.cdn.bcebos.com/user-9bvf6kgrva4g/app-bz3kiaoiusxt/20260529/图片_1780065381304.png")',
              backgroundSize: '300%',
              backgroundPosition: '100% 100%',
              filter: 'sepia(0.8) hue-rotate(40deg) saturate(1.2)',
              opacity: 0.3
            }}
          ></div>
          <div className="z-10 relative flex w-full justify-between items-end">
            <div className="bg-[#FFF8E7]/90 p-3 border-2 border-[#5D4037] rounded shadow-sm">
              <h3 className="font-pixel text-xl text-[#3E2723] mb-2">{character.company_size}公司办公室</h3>
              <p className="font-terminal text-[#795548] text-lg font-bold">系统时间: {new Date(character.game_date).toLocaleDateString()}</p>
            </div>
            <div className="flex gap-4">
              <div className="bg-[#FFE0B2]/90 border-2 border-[#5D4037] p-2 max-w-xs text-center hidden md:block rounded shadow-sm">
                <p className="text-[#8B5A2B] font-pixel text-sm mb-1">经营状态</p>
                <p className="text-[#3E2723] font-terminal text-sm font-bold">{character.money > 10000 ? '业绩优秀' : (character.money > 2000 ? '业绩正常' : '业绩不佳')}</p>
              </div>
              {character.active_event && (
                <div className="bg-[#FFCDD2]/90 border-2 border-[#D32F2F] p-2 max-w-xs animate-bounce rounded shadow-sm">
                  <p className="text-[#D32F2F] font-pixel text-sm mb-1">! 突发事件 !</p>
                  <p className="text-[#3E2723] font-terminal text-sm font-bold">{character.active_event.title}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 任务列表 */}
        <div className="flex-1 card-pixel flex flex-col min-h-[400px]">
          <div className="flex justify-between items-center mb-4 border-b-[4px] border-[#5D4037] pb-2">
            <div>
              <h3 className="font-pixel text-[#8B5A2B]">📝 待办任务</h3>
              <p className="text-[#795548] text-xs font-terminal mt-1 font-bold">当前项目: {character.current_project?.title || '待定'} (Day {character.project_day}/14)</p>
            </div>
            <span className="font-terminal text-[#795548] font-bold">剩余: {activeTasks.length}</span>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-4">
            {activeTasks.length === 0 ? (
              <p className="text-center font-terminal text-[#795548] py-8 font-bold">
                {character.current_project?.is_broken_down 
                  ? '太棒了，今天的任务全搞定了！' 
                  : '你看起来需要找导师帮你规划一下新项目！'}
              </p>
            ) : (
              activeTasks.map((task: any) => {
                const isHighlight = task.id === recommendedTaskId || task.is_priority;
                return (
                <div key={task.id} className={`border-[4px] ${task.is_promotion ? 'border-[#FFD54F] bg-[#FFF8E7]' : (isHighlight ? 'border-[#D32F2F] bg-[#FFEBEE]' : 'border-[#5D4037] bg-[#FFF3E0]')} p-4 shadow-card rounded transition-transform hover:-translate-y-1 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
                  <div>
                    <h4 className={`font-pixel text-sm mb-2 ${task.is_promotion ? 'text-[#F57F17]' : (isHighlight ? 'text-[#D32F2F]' : 'text-[#3E2723]')}`}>
                      {isHighlight && !task.is_promotion && task.id === recommendedTaskId ? <span className="text-white bg-[#D32F2F] px-1 mr-2 rounded text-xs">[每日推荐]</span> : (isHighlight && !task.is_promotion ? <span className="text-white bg-[#D32F2F] px-1 mr-2 rounded text-xs">[高优]</span> : '')}
                      {task.name}
                    </h4>
                    <div className="font-terminal text-[#795548] font-bold flex gap-4 text-lg">
                      <span>体力: -{task.ap_cost}</span>
                      <span className="text-[#4CAF50]">经验: +{task.exp_reward}</span>
                      {task.money_reward > 0 && <span className="text-[#F57F17]">¥{task.money_reward}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    {task.is_promotion ? (
                      <button className="btn-pixel whitespace-nowrap flex-1 !bg-[#FFD54F] !text-[#3E2723] hover:!bg-[#FFC107]" onClick={() => handleDoTask(task)}>发起答辩</button>
                    ) : (
                      <button className="btn-pixel-accent whitespace-nowrap flex-1" onClick={() => handleDoTask(task)}>执行任务</button>
                    )}
                    {character.level >= 3 && !task.is_event && !task.is_meeting && !task.is_promotion && (
                      <button className="btn-pixel whitespace-nowrap !bg-[#29B6F6] !text-white hover:!bg-[#039BE5] flex-1" onClick={() => handleDelegateTask(task)}>委派 [-10 AP]</button>
                    )}
                  </div>
                </div>
              )})
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
