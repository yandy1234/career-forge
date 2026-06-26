export interface Task {
  id: string;
  name: string;
  ap_cost: number;
  exp_reward: number;
  money_reward: number;
  is_priority: boolean;
  is_event?: boolean;
  is_meeting?: boolean;
  is_weekly_report?: boolean;
  completed: boolean;
  delegated?: boolean;
  completed_day?: number;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  tasks: Task[];
  is_broken_down: boolean;
}

export const getRandomProject = (completedIds: string[], level: number, industry: string = '互联网', func: string = '技术'): Project => {
  const isHighLevel = level >= 4;
  
  let funcTasks = [];
  if (isHighLevel) {
    funcTasks = [
      '制定年度战略规划', '主导跨部门资源协调', '参加行业峰会演讲', 
      '向董事会汇报业绩', '决定核心业务转型', '主导关键人才引进', 
      '与政府监管部门对接', '敲定重大投资并购案', '批准百万级营销预算',
      '公司全员大会动员', '签署战略级大单', '调整核心组织架构'
    ];
  } else {
    switch(func) {
      case '技术': 
        funcTasks = ['API接口开发', '数据库表设计', '前端页面重构', '修复线上严重Bug', '编写自动化测试', '技术方案调研', '部署架构优化', '代码Review']; 
        break;
      case '产品': 
        funcTasks = ['竞品数据分析', '核心模块PRD撰写', '交互原型设计', '需求评审会组织', '用户访谈记录', '埋点数据验收', '产品路线图规划', '数据漏斗分析']; 
        break;
      case '运营': 
        funcTasks = ['节假日活动策划', '社群用户促活', '裂变海报文案', '投放渠道ROI分析', '客服客诉处理', '大V商务合作', '增长模型测算', '用户体验走查']; 
        break;
      case '市场': 
        funcTasks = ['品牌公关稿撰写', '展会物料筹备', '媒体投放矩阵规划', '代言人合同拟定', '市场占有率分析', 'KOL合作洽谈', '发布会现场统筹', '危机公关预案']; 
        break;
      case '人事': 
        funcTasks = ['简历筛选与初试', '员工入职培训', '绩效考核方案收集', '团建活动组织', '薪酬福利计算', '离职面谈记录', '人才盘点报告', '制定激励计划']; 
        break;
      case '财务': 
        funcTasks = ['员工报销审核', '月度对账与结账', '税务申报准备', '项目成本核算', '资金流预算编报', '发票开具与管理', '年度审计配合', '投资收益测算']; 
        break;
      case '销售': 
        funcTasks = ['客户线索摸排', '陌生拜访与破冰', '销售合同走查', '大客户客情维护', '催收逾期款项', '销售数据日报', '渠道代理商拓展', '定制化方案报价']; 
        break;
      case '设计': 
        funcTasks = ['主视觉海报设计', 'UI规范组件库更新', '活动落地页切图', '产品Logo升级', '动效演示制作', '宣传视频剪辑', '品牌周边物料设计', '交互细节打磨']; 
        break;
      default: 
        funcTasks = ['收集业务需求', '处理日常工单', '编写业务文档', '参与小组讨论', '跟进跨组进度', '整理会议纪要', '复盘数据指标', '梳理执行流程'];
    }
  }

  // Shuffle tasks
  const shuffledTasks = funcTasks.sort(() => 0.5 - Math.random());
  
  // Base AP depends on level
  const maxAp = 50 + (level - 1) * 50; // New scaling: 50, 100, 150, 200, 250
  const baseTaskAp = Math.floor(maxAp * 0.45);
  const levelMultiplier = Math.pow(2.2, level - 1);
  const baseMoney = Math.floor(100 * levelMultiplier);
  
  // Tasks roughly covers 14 days with ~2 tasks/day. About 28 tasks.
  const taskCount = 14 + level * 2; // For level 1: 16 tasks. Actually 14 days, max 2 per day = 28. Let's make it 20-25.
  const actualTaskCount = 18 + level * 2;
  
  const tasks = [];
  for (let i = 0; i < actualTaskCount; i++) {
    const isPriority = Math.random() > 0.65; // ~35% are priority
    const taskNameBase = shuffledTasks[i % shuffledTasks.length];
    // Vary the names slightly
    const taskName = i < shuffledTasks.length ? taskNameBase : `${taskNameBase} (推进)`;
    
    tasks.push({
      id: `task_${Date.now()}_${i}`,
      name: taskName,
      ap_cost: baseTaskAp + Math.floor(Math.random() * 5) - 2,
      exp_reward: 10 * level,
      money_reward: isPriority ? baseMoney : Math.floor(baseMoney / 2),
      is_priority: isPriority,
      completed: false
    });
  }

  const projId = `dynamic_proj_${Date.now()}`;
  const titleType = isHighLevel ? '战略级' : '核心';
  const titlesList = [
    `Q${Math.floor(Math.random()*4)+1} ${industry}行业${titleType}项目`,
    `代号 [${String.fromCharCode(65 + Math.floor(Math.random()*26))}-${Math.floor(Math.random()*100)}] 攻坚战`,
    `${industry}市场${titleType}破局计划`,
    `${industry}创新业务落地一期工程`
  ];
  const title = titlesList[Math.floor(Math.random() * titlesList.length)];

  return {
    id: projId,
    title,
    description: `针对${industry}行业的最新市场动态，我们需要由${func}部门牵头完成此次攻坚。`,
    tasks: tasks,
    is_broken_down: false
  };
};
