export const RANDOM_EVENTS = [
  {
    id: "slack_master_tea",
    title: "下午茶局",
    description: "下午三点，摸鱼达人悄悄拉了一个群，问大家要不要点奶茶，并暗示他刚刚听到了一点关于年终奖的风声。",
    related_npc: "摸鱼达人-小李",
    npc_role: "摸鱼达人",
    npc_personality: "信息灵通，热衷八卦，从不主动干活"
  },
  {
    id: "overtime_crazy",
    title: "深夜会议",
    description: "晚上10点，加班狂魔还在群里发项目进度，并且私聊你，希望你能一起来过一下明天要交付的文档。",
    related_npc: "加班狂魔-大伟",
    npc_role: "加班狂魔",
    npc_personality: "精力旺盛，热爱工作，极其卷"
  },
  {
    id: "admin_gossip",
    title: "复印机旁的秘密",
    description: "你去复印文件时，行政大姐正在那整理资料。她神秘兮兮地看了看四周，好像有话要对你说。",
    related_npc: "行政-张大姐",
    npc_role: "行政大姐",
    npc_personality: "掌握全公司物资与八卦，喜欢和讨喜的年轻人分享信息"
  },
  {
    id: "layoff_rumor",
    title: "裁员风波",
    description: "公司最近流传着要裁员的谣言，人心惶惶。你注意到HR频繁和各个部门主管开会。",
    related_npc: "HR-李姐",
    npc_role: "HR",
    npc_personality: "公事公办，但私下里会给点暗示"
  },
  {
    id: "urgent_project",
    title: "紧急项目变更",
    description: "客户突然改变了需求，要求本周内重新交付一个版本，整个团队需要加班。",
    related_npc: "项目经理-老王",
    npc_role: "项目经理",
    npc_personality: "焦虑，催促进度，希望团队能共度难关"
  },
  {
    id: "tech_failure",
    title: "线上故障",
    description: "系统突然发生严重故障，导致大量用户投诉，高层非常震怒。",
    related_npc: "技术总监-张哥",
    npc_role: "技术总监",
    npc_personality: "严厉，追求技术极致，不容许低级错误"
  },
  {
    id: "budget_cut",
    title: "预算削减",
    description: "因为经济大环境不好，部门的活动和项目预算被砍掉了一半，需要重新规划。",
    related_npc: "财务总监-钱总",
    npc_role: "财务总监",
    npc_personality: "抠门，看重投资回报率，讲究数字说话"
  },
  {
    id: "new_boss",
    title: "空降高管",
    description: "原来的直属领导被调走，空降了一位背景深厚的新领导，带来了一套新的考核标准。",
    related_npc: "新任总监-赵总",
    npc_role: "新任总监",
    npc_personality: "强势，雷厉风行，喜欢用数据考核员工"
  },
  {
    id: "slacker_colleague",
    title: "带薪摸鱼",
    description: "你发现有位同事每天都在茶水间摸鱼，但他似乎知道公司各个部门的八卦和小道消息。",
    related_npc: "摸鱼达人-小李",
    npc_role: "摸鱼达人",
    npc_personality: "散漫，说话漫不经心，但人脉极广，擅长混水摸鱼"
  },
  {
    id: "workaholic_colleague",
    title: "疯狂内卷",
    description: "有个同事每天加班到凌晨，还喜欢在工作群里@所有人，给你造成了极大的卷王压力。",
    related_npc: "加班狂魔-老张",
    npc_role: "加班狂魔",
    npc_personality: "激进，工作狂，极其看重任务的完成度和优先级"
  },
  {
    id: "intern_trouble",
    title: "带实习生",
    description: "HR塞给你一个刚毕业的实习生让你带，他虽然什么都不懂，但学习热情高涨，经常缠着你问问题。",
    related_npc: "实习生-小小白",
    npc_role: "实习生",
    npc_personality: "单纯，容易被骗，职场小白，但态度极其端正"
  },
  {
    id: "admin_gossip",
    title: "行政部的秘密",
    description: "去领办公用品时，行政大姐悄悄告诉你，上面最近正在密谋一次大的组织架构调整。",
    related_npc: "行政大姐-王姐",
    npc_role: "行政",
    npc_personality: "热心肠，大嗓门，掌握着公司上下的所有后勤和八卦"
  },
  {
    id: "gossip_king",
    title: "小道消息满天飞",
    description: "有同事偷偷把你拉到一个没有任何领导的“吐槽群”里，里面各种半真半假的八卦满天飞。",
    related_npc: "八卦达人-Tony",
    npc_role: "八卦达人",
    npc_personality: "话多，喜欢添油加醋，情报真假参半，但很活跃"
  }
];

export const EXECUTIVE_EVENTS = [
  {
    id: "gov_inspection",
    title: "突击合规审查",
    description: "市场监管局突然派人来公司进行反垄断和数据合规审查，需要立刻指派专人对接。",
    related_npc: "监管局-赵局长",
    npc_role: "市场监管局",
    npc_personality: "铁面无私，讲究规矩，但偶尔也会暗示需要企业的诚意"
  },
  {
    id: "competitor_attack",
    title: "竞品恶意抹黑",
    description: "竞争对手在媒体上发布了大量针对你们的负面公关文章，投资人表示担忧。",
    related_npc: "竞争公司-孙董事长",
    npc_role: "竞争对手",
    npc_personality: "笑面虎，说话阴阳怪气，喜欢试探你的底牌"
  },
  {
    id: "mayor_banquet",
    title: "市长商业酒会",
    description: "市长举办了企业家交流酒局，这是争取明年重点扶持名单的绝佳机会。",
    related_npc: "市长-钱市长",
    npc_role: "市长",
    npc_personality: "深不可测，说话喜欢打太极，看重企业对本地的实际贡献"
  }
];

export function getRandomEvent(level: number = 1) {
  const isExecutive = level >= 6;
  const targetPool = isExecutive ? [...RANDOM_EVENTS, ...EXECUTIVE_EVENTS] : RANDOM_EVENTS;
  const randomIndex = Math.floor(Math.random() * targetPool.length);
  return JSON.parse(JSON.stringify(targetPool[randomIndex]));
}
