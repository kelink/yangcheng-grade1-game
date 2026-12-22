// @ts-nocheck
import { renderSquadAvatarSvg, renderSquadPortraitHtml } from '../characters/squad.ts';
/**
 * 《三角洲行动 · 羊城特训营》战术情报官云雀（LARK）与课前简报模块
 * - 原创高精 WebP 肖像 + 纯矢量 SVG 回退（5 种表情：idle / hype / shock / laugh / proud）
 * - 覆盖全部 5 大专项小游戏 + 3 款三角洲 2D/3D 行动简报！
 */
function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const EXPRESSIONS = ['idle', 'hype', 'shock', 'laugh', 'proud'];

// ==================== 1. 三角洲小队情报官档案 ====================
const NPC_PROFILES = {
  delta: {
    id: 'delta',
    name: '云雀 · LARK',
    shortName: '情报官云雀',
    role: '战术情报官',
    accent: '#10B981',
    accent2: '#F59E0B',
    bg: '#0C241D',
  },
};

function getNpcProfile(_themeId) {
  return NPC_PROFILES.delta;
}

// ==================== 2. 5 表情纯矢量 SVG 回退头像（零 emoji） ====================
function renderNpcAvatar(_themeId, expression, uidSuffix) {
  const expr = EXPRESSIONS.includes(expression) ? expression : 'idle';
  return renderSquadAvatarSvg('npc', {
    expression: expr,
    uid: uidSuffix,
    size: 56,
    className: `npc-avatar-svg expr-${expr}`,
  });
}

// ==================== 3. NPC 俏皮/抖音风/无厘头台词库 ====================
// 规则：干净健康、零脏话、零伤人、零答案剧透！
const NPC_DIALOGUES = {
  nav: {
    grade: [
      { text: '叮！系统检测到你大脑闲着发霉，派发今日主线任务：把一年级拿下！奖励嘛…先画个大饼，抽盲盒真香～', badge: '主线任务', expr: 'hype' },
      { text: '家人们谁懂啊，本 NPC 蹲草丛等了一整天，就等你点一年级上号开冲！', badge: '主线任务', expr: 'idle' },
      { text: '紧急播报：知识盲盒库存告急！速选一年级开局搬砖，赢币开包不要客气！', badge: '空投播报', expr: 'shock' },
      { text: '嘘，别告诉作业本，我偷偷把学习改成打怪升级啦！快选一年级领装备！', badge: '主线任务', expr: 'laugh' },
    ],
    semester: [
      { text: '左边上学期，右边下学期！本 NPC 掐指一算，你今天的手气适合大杀四方！', badge: '主线任务', expr: 'proud' },
      { text: '选择困难症发作？闭眼蒙一个……开玩笑的，挑你最想通关的那个学期冲！', badge: '支线提示', expr: 'laugh' },
      { text: '报告队长！上下学期传送门已充能 100%，请问先空降哪一片大陆？', badge: '主线任务', expr: 'hype' },
    ],
    subject: [
      { text: '语数英三巨头已上线！挑一个先拿捏，剩下的排队等咱们收拾！', badge: '主线任务', expr: 'hype' },
      { text: '语文练嘴皮、数学开外挂、英语飙洋文——你今天想激活哪颗超能力芯片？', badge: '任务简报', expr: 'proud' },
      { text: '本 NPC 刚泡好枸杞茶，就等你选个科目开表演啦！', badge: '主线任务', expr: 'idle' },
    ],
    units: [
      { text: '点亮任意单元，先看【原理】再学【方法】，最后直接拿捏 Boss！拒绝瞎蒙，靠脑子赢超帅！', badge: '任务清单', expr: 'proud' },
      { text: '偷偷告诉你：选 12 题或 16 题强化模式，额外闯关币直接发到手软！', badge: '情报速递', expr: 'laugh' },
      { text: '上方专项小游戏藏着秘籍！想先热个身的话，点进去本 NPC 给你开小灶！', badge: '支线任务', expr: 'hype' },
    ],
  },

  lesson: {
    principle: [
      { text: '先别急着莽！高手过招都先看【原理】这一关——搞懂“为啥”，后面题全成送分童子！', badge: '原理速递', expr: 'proud' },
      { text: '叮！本 NPC 已把知识点熬成浓汤，趁热喝一口，待会打怪伤害翻倍！', badge: '原理速递', expr: 'hype' },
      { text: '这页只有十几秒，看完你就能懂出题老师的小算盘，嘻嘻～', badge: '原理速递', expr: 'laugh' },
    ],
    method: [
      { text: '原理懂了？来！把这 3 步秘籍塞进小口袋，待会进战场直接抄“合法近道”！', badge: '方法秘籍', expr: 'hype' },
      { text: '点亮每张方法卡，就像给装备打上闪光附魔！准备好了就喊一声冲呀！', badge: '方法秘籍', expr: 'proud' },
      { text: '记住口诀不迷路，比背着书包满山跑省力多啦！', badge: '方法秘籍', expr: 'laugh' },
    ],
  },

  briefing: {
    cn_blend: [
      { text: '支线任务刷新：把声母和韵母拉来“撞一下”，它们一碰就会蹦出读音，超解压！', badge: '支线简报', expr: 'hype' },
      { text: '欢迎光临拼音碰碰车工坊！先看原理再撞车，读不准算本 NPC 的假发输！', badge: '支线简报', expr: 'laugh' },
    ],
    cn_trace: [
      { text: '田字格已铺好！快伸出你平时抓零食最灵活的魔法手指，给本 NPC 露一手！', badge: '支线简报', expr: 'hype' },
      { text: '支线任务：让汉字住进田字格的正中间！别歪到邻居阳台上去哦～', badge: '支线简报', expr: 'laugh' },
    ],
    math_lab: [
      { text: '欢迎来到【物理外挂】实验室！看完 7 大动画，数字在你眼里会排着队跳舞！', badge: '支线简报', expr: 'proud' },
      { text: '数学不是死算！先跟动画看懂套路，待会别人掰手指你已经点下一题了～', badge: '支线简报', expr: 'hype' },
    ],
    en_speak: [
      { text: '话筒递给你！大声飙一句英语，哪怕带点广式口音，本 NPC 也第一个给你狂拍彩虹屁！', badge: '支线简报', expr: 'hype' },
      { text: '不怕念歪，就怕不敢开口！跟着外教示范嘟嘟嘴，直接变身班级口语小网红！', badge: '支线简报', expr: 'laugh' },
    ],
    en_trace: [
      { text: '四线三格 VIP 座位已就位！帮英文字母找准自己的楼层，千万别爬上屋顶掉下来～', badge: '支线简报', expr: 'proud' },
      { text: '手指就位！写出最丝滑的英文字母，让本 NPC 截图发个宇宙朋友圈！', badge: '支线简报', expr: 'laugh' },
    ],
  },

  // 任务提示：绝不剧透答案！
  hint: {
    cn_pinyin: [
      { text: '标调口诀急救包：有 a 找 a，没 a 找 o/e，i、u 并列标在后面！眼睛擦亮点～', badge: '方法提示', expr: 'idle' },
      { text: '声调帽别戴歪啦！先读一遍心里听听声调是平、升、拐弯还是往下掉～', badge: '任务提示', expr: 'proud' },
    ],
    cn_blend: [
      { text: '先点声母再点韵母，然后猛点「拼一拼」！听清声音再挑答案，稳稳拿下！', badge: '任务提示', expr: 'hype' },
      { text: '前音轻短后音重，两音相连猛一碰！耳朵竖成小天线听仔细咯～', badge: '方法提示', expr: 'idle' },
    ],
    cn_trace: [
      { text: '田字格已铺好！快伸出你平时抓零食最灵活的魔法手指，给本 NPC 露一手！', badge: '任务提示', expr: 'hype' },
      { text: '跟着浅灰范字慢慢描，横平竖直稳如泰山，写完记得点下方发射能量！', badge: '方法提示', expr: 'proud' },
    ],
    cn_unit: [
      { text: '先默读题干抓关键词！哪个选项读起来最顺嘴、意思最搭，答案多半就是它～', badge: '任务提示', expr: 'idle' },
      { text: '别急着秒点，左右四个选项逐个过一遍安检，坏冒牌货马上露馅！', badge: '方法提示', expr: 'proud' },
    ],
    math_make10: [
      { text: '本 NPC 偷瞄了出题老师草稿纸…咳，风太大吹糊了！提示：先找大数差几满十～', badge: '方法提示', expr: 'laugh' },
      { text: '快点右边的草莓飞进蒸笼凑满 10！满十以后剩下的加起来，光速出答案！', badge: '任务提示', expr: 'hype' },
    ],
    math_break10: [
      { text: '大数太胖减不动？先把它拆出“一整笼 10”，用 10 减去减数，再加散落的个位数！', badge: '方法提示', expr: 'proud' },
      { text: '不会的话偷偷点【动画讲一讲】，本 NPC 给你把蒸笼劈开演示一遍～', badge: '情报提示', expr: 'laugh' },
    ],
    math_bonds: [
      { text: '想象两只零食碗：知道总数和左碗，数数还差几个才能装满右碗～', badge: '方法提示', expr: 'idle' },
      { text: '分与合就像双胞胎，把右边藏起来的数凑回左边试试看！', badge: '任务提示', expr: 'proud' },
    ],
    math_frog: [
      { text: '把小青蛙叫出来：加法往右蹦，减法往左蹦，数准跳了几下，千万别多蹦一格！', badge: '方法提示', expr: 'hype' },
      { text: '小心别被起跳点绕晕啦——先站稳第一个数，再数要蹦多少格！', badge: '任务提示', expr: 'idle' },
    ],
    math_abacus: [
      { text: '数位规矩记心头：十位住“几个十”，个位住“几个一”；个位满十记得往左进 1！', badge: '方法提示', expr: 'proud' },
      { text: '对齐数位最稳妥，十位管十位、个位管个位，别串门哦！', badge: '任务提示', expr: 'idle' },
    ],
    math_shape: [
      { text: '摸摸大脑里的积木：圆滚滚爱乱跑？还是方方正正有尖角？特征一眼认出来！', badge: '方法提示', expr: 'idle' },
      { text: '数一数有几条直边、几个尖角，别被歪着放的图形骗到啦～', badge: '任务提示', expr: 'laugh' },
    ],
    math_shop: [
      { text: '掏出你的小老板计算器：找零就用【付款减去标价】，合计就把两件加起来！', badge: '方法提示', expr: 'proud' },
      { text: '叮！购物街 NPC 上线，算清楚找多少钱，别多付给老板啦～', badge: '任务提示', expr: 'laugh' },
    ],
    math_compare: [
      { text: '鳄鱼大嘴永远朝向更大的那个数！先看数位多不多，一样多再比高位！', badge: '方法提示', expr: 'hype' },
      { text: '左边大还是右边大？贪吃鳄鱼替你张大嘴，别指反方向咯！', badge: '任务提示', expr: 'laugh' },
    ],
    math_clock: [
      { text: '短胖是时针、长瘦是分针！先盯分针指哪儿（12 是整点、6 是半点），再看时针！', badge: '方法提示', expr: 'proud' },
      { text: '半点时时针悄悄躲在两个数字中间，挑小的那个读就准啦！', badge: '任务提示', expr: 'idle' },
    ],
    math_position: [
      { text: '先找准“参照物是谁”！想象自己站进去，它的左边右边、上面下面马上就清楚了！', badge: '方法提示', expr: 'idle' },
      { text: '别急着乱指，小手举起来在空中比划一下上下左右，稳得一批！', badge: '任务提示', expr: 'laugh' },
    ],
    math_general: [
      { text: '稳住别慌，咱先读清符号是加还是减！需要帮忙就点【动画讲一讲】充波电！', badge: '任务提示', expr: 'idle' },
      { text: '出题老师正趴在窗边偷看呢，给他来个丝滑正确操作吓一跳！', badge: '任务提示', expr: 'laugh' },
    ],
    en_listen: [
      { text: '点【再读】把耳朵凑近点！抓住开头和结尾的发音，答案立马跳出来～', badge: '方法提示', expr: 'hype' },
      { text: '小雷达开到最大！听清那个单词的节奏，别被长得像的捣蛋鬼唬住！', badge: '任务提示', expr: 'idle' },
    ],
    en_speak: [
      { text: '先听一遍示范，再按下麦克风大声读出来！自信的声音自带 100 分滤镜！', badge: '任务提示', expr: 'hype' },
      { text: '敢张嘴就是全场最靓的崽！读得越大声，Boss 血条抖得越厉害！', badge: '任务提示', expr: 'laugh' },
    ],
    en_trace: [
      { text: '四线三格 VIP 座位！看清字母占哪几格，对齐第三条红基线写超帅～', badge: '方法提示', expr: 'proud' },
      { text: '魔法手指启动！照着范字稳稳滑过去，写完点按钮发射能量！', badge: '任务提示', expr: 'hype' },
    ],
    en_dialogue: [
      { text: '想象自己是动漫主角正在跟同学聊天！先读中文场景，再选最礼貌最搭的那句！', badge: '方法提示', expr: 'laugh' },
      { text: '先听懂对方在问什么，再把最合适的回话甩过去，稳稳拿分！', badge: '任务提示', expr: 'idle' },
    ],
    en_missing_letter: [
      { text: '把单词轻声读出来！缺口处发出什么音，就请对应的字母小兵站进去～', badge: '方法提示', expr: 'proud' },
      { text: '给空位挨个试装字母，读起来最顺耳的那个就是正品！', badge: '任务提示', expr: 'idle' },
    ],
    en_balloon: [
      { text: '点【再读】听发音，把对应的中英文气球戳破！注意别看花眼啦～', badge: '任务提示', expr: 'hype' },
      { text: '这个词天天见面！想一想它长什么样，稳稳出手戳中靶心！', badge: '方法提示', expr: 'idle' },
    ],
    en_prep: [
      { text: '盯紧图里小东西跟家具的关系：是贴在表面、藏在里面、躲在底下还是靠在旁边？回忆方位小口诀～', badge: '方法提示', expr: 'proud' },
      { text: '小眼睛放大两倍！先看小物件在哪个方向，再默念对应的英语方位词，别被调皮选项骗了！', badge: '任务提示', expr: 'laugh' },
    ],
  },

  correct: [
    { text: '家人们谁懂啊，这题刚出场就被你秒成渣渣！你的脑子是不是偷偷连了 WiFi 7？', badge: '高光播报', expr: 'hype' },
    { text: '漂亮！这一击比我老板改 PPT 的速度还快！', badge: '高光播报', expr: 'laugh' },
    { text: '稳得像焊在地面上的电饭煲！继续保持这个手感！', badge: '战况播报', expr: 'proud' },
    { text: '好家伙，对面血条当场蒸发一截，我都替他心疼两秒！', badge: '战况播报', expr: 'laugh' },
    { text: '教科书级操作！本 NPC 已经掏出小本本抄你作业啦！', badge: '高光播报', expr: 'hype' },
  ],

  combo2: [
    { text: '双连击达成！手感开始发烫了，屏幕都要被你戳冒烟啦！', badge: '连击播报', expr: 'hype' },
    { text: '二连斩！本 NPC 刚刚把爆米花都吓掉了两颗！', badge: '连击播报', expr: 'laugh' },
  ],

  combo3: [
    { text: '铁隼指挥塔刚发来求援信号：问能不能让小队慢两招？我说不行，咱手正热着呢！', badge: '三连高能', expr: 'proud' },
    { text: '三连暴击！这波配合堪称教科书级战术突防！', badge: '三连高能', expr: 'hype' },
    { text: '对面护盾都开始冒烟了，快趁热再补一发精准锁定！', badge: '三连高能', expr: 'laugh' },
  ],

  combo5: [
    { text: '五连神操作！你是把百科全书拌着奶茶喝进肚子里了吗？封神了！', badge: '超神播报', expr: 'hype' },
    { text: '【全服广播】发现野生学霸一枚！Boss 连夜扛着火车跑路啦！', badge: '超神播报', expr: 'shock' },
    { text: '救命！光效太闪本 NPC 墨镜都裂了，这脑回路简直 5G 满格！', badge: '超神播报', expr: 'laugh' },
  ],

  wrong: [
    { text: '哎呀手滑啦！绝对是屏幕涂了花生油，不是你不会！看一眼原理充波电，反手一个绝杀！', badge: '战术鼓励', expr: 'laugh' },
    { text: '没关系没关系！刚才只是热身踩了个香蕉皮，记住这招待会再遇它直接秒！', badge: '战术鼓励', expr: 'idle' },
    { text: '差一点点就捅破窗户纸啦！本 NPC 给你把这题装进回炉箱，等会咱连本带利赢回来！', badge: '战术鼓励', expr: 'proud' },
    { text: '哇，这题长得太阴险连我都要揉揉眼！看懂解析就是白捡一个新技能！', badge: '战术鼓励', expr: 'shock' },
  ],

  lastQuestion: [
    { text: '【高能预警】Boss 血条只剩 1% 啦！轻轻一戳就能领空投盲盒！', badge: '高能预警', expr: 'shock' },
    { text: '决胜局响铃！最后这一题拿下，全场 MVP 宝座直接刻上你的大名！', badge: '高能预警', expr: 'hype' },
  ],

  traceReady: [
    { text: '字写得有点帅呀！快戳下面发光按钮，让这一笔变成大招飞出去！', badge: '蓄力完成', expr: 'hype' },
    { text: '收笔漂亮！本 NPC 已经开始帮你准备鼓掌了，快发射能量吧！', badge: '蓄力完成', expr: 'proud' },
  ],

  speakDone: [
    { text: '哇这发音太丝滑了，耳朵都被你唱怀孕…不对，听酥啦！', badge: '口语高光', expr: 'hype' },
    { text: '大声开麦就是帅！给你颁个【全场最敢说】小金牌！', badge: '口语高光', expr: 'proud' },
  ],

  victory: [
    { text: '任务圆满完成！本 NPC 感动得差点把假发摘下来给你鼓掌！', badge: '通关庆典', expr: 'laugh' },
    { text: '全体起立！今天这战绩发朋友圈，连隔壁班猫主子都要给你点赞！', badge: '通关庆典', expr: 'hype' },
    { text: '漂亮收官！快去领空投盲盒吧，希望你一发入魂开出传说闪卡！', badge: '空投播报', expr: 'proud' },
  ],

  gachaOpen: [
    { text: '盲盒摊开张！先搓搓小手吹口仙气，听说微笑抽卡出 UR 概率精神翻倍～', badge: '空投播报', expr: 'hype' },
    { text: '叮！全息卡包列队等待翻牌！本 NPC 已经提前准备好羡慕的表情了！', badge: '空投播报', expr: 'laugh' },
  ],
};

function mapQuestionToHintKey(q) {
  if (!q) return 'math_general';
  const k = String(q.kind || '');
  if (k === 'cn_pinyin_tone') return 'cn_pinyin';
  if (k === 'cn_blend') return 'cn_blend';
  if (k === 'cn_trace') return 'cn_trace';
  if (k.startsWith('cn_')) return 'cn_unit';

  if (k === 'make10') return 'math_make10';
  if (k === 'sub20') return 'math_break10';
  if (k === 'bond5' || k === 'missing10') return 'math_bonds';
  if (k === 'add5' || k === 'sub5' || k === 'add10' || k === 'sub10' || k === 'ten_plus') return 'math_frog';
  if (k === 'placevalue' || k === 'column100' || k === 'mental100' || k === 'mental100_carry' || k === 'neighbor100') return 'math_abacus';
  if (k === 'shape2d' || k === 'shape3d') return 'math_shape';
  if (k === 'shop' || k === 'shop_sum') return 'math_shop';
  if (k === 'compare') return 'math_compare';
  if (k === 'clock') return 'math_clock';
  if (k === 'position') return 'math_position';

  if (k === 'en_listen_pick') return 'en_listen';
  if (k === 'en_speak') return 'en_speak';
  if (k === 'en_trace') return 'en_trace';
  if (k === 'en_dialogue' || k === 'en_phrase') return 'en_dialogue';
  if (k === 'en_missing_letter') return 'en_missing_letter';
  if (k === 'en_prep') return 'en_prep';
  if (k === 'en_balloon_en' || k === 'en_balloon_zh') return 'en_balloon';

  if (q.subject === 'cn') return 'cn_unit';
  if (q.subject === 'en') return 'en_balloon';
  return 'math_general';
}

function pickLine(category, subKey, idx) {
  let pool = null;
  if (category === 'nav') pool = NPC_DIALOGUES.nav[subKey] || NPC_DIALOGUES.nav.grade;
  else if (category === 'lesson') pool = NPC_DIALOGUES.lesson[subKey] || NPC_DIALOGUES.lesson.principle;
  else if (category === 'briefing') pool = NPC_DIALOGUES.briefing[subKey] || NPC_DIALOGUES.briefing.math_lab;
  else if (category === 'hint') pool = NPC_DIALOGUES.hint[subKey] || NPC_DIALOGUES.hint.math_general;
  else if (category === 'combo') {
    const s = Number(subKey) || 2;
    pool = s >= 5 ? NPC_DIALOGUES.combo5 : s >= 3 ? NPC_DIALOGUES.combo3 : NPC_DIALOGUES.combo2;
  } else if (Array.isArray(NPC_DIALOGUES[category])) {
    pool = NPC_DIALOGUES[category];
  }
  if (!pool || !pool.length) pool = NPC_DIALOGUES.nav.grade;
  const n = typeof idx === 'number' && !Number.isNaN(idx) ? Math.abs(Math.floor(idx)) : 0;
  const item = pool[n % pool.length];
  return {
    text: item.text,
    badge: item.badge || '主线任务',
    expr: EXPRESSIONS.includes(item.expr) ? item.expr : 'idle',
    poolSize: pool.length,
  };
}

// ==================== 4. 五大专项小游戏课前「原理 + 方法」简报 ====================
const MINI_GAME_BRIEFINGS = {
  cn_blend: {
    id: 'cn_blend',
    title: '拼音拼读工坊',
    icon: '🔤',
    questBadge: '支线任务已刷新',
    principle: {
      title: '声母 + 韵母 + 声调 = 完整音节',
      summary: '每个汉字的拼音就像两节动车：前面的【声母】负责轻短起步，后面的【韵母+声调】负责响亮拉长；两音快速碰撞，就合成了一个音节！',
      diagramType: 'cn_blend',
      formula: '声母（轻短） + 介母（可选） + 韵母声调（重长） → 音节',
    },
    method: {
      title: '三步碰碰车拼读法',
      steps: [
        '① 先轻点声母，读得又轻又短（如 b，不要拖出“bō”）',
        '② 再点韵母看声调帽，读准声调高低起伏（如 ā 一声平平）',
        '③ 点「拼一拼」猛撞在一起，一口气连读出整个汉字音节！',
      ],
      mnemonic: '口诀：前音轻短后音重，两音相连猛一碰！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到拼音拼读工坊！原理是声母轻短起步，韵母带声调响亮拉长，碰撞就合成音节。方法很简单：一点声母，二看声调，三猛一碰连读！准备好了就点懂了开冲！',
  },
  cn_trace: {
    id: 'cn_trace',
    title: '田字格写字练习',
    icon: '✍️',
    questBadge: '支线任务已刷新',
    principle: {
      title: '田字格横中线 + 竖中线 = 汉字坐标',
      summary: '田字格把方框分成均匀四块，中间的十字虚线能帮你锁住重心：横平竖直、居中不偏，写出来的汉字才会站得笔直又漂亮！',
      diagramType: 'cn_trace',
      formula: '先横后竖 · 先撇后捺 · 从上到下 · 从左到右',
    },
    method: {
      title: '三步稳手临摹法',
      steps: [
        '① 先看上方拼音和总笔画数，心里过一遍先写哪一笔',
        '② 手指贴着浅灰范字慢慢描，重要笔画尽量贴近十字中线',
        '③ 写歪了点「撤销」，写完后点击「隐藏范字」挑战盲写！',
      ],
      mnemonic: '口诀：头顶留白脚踩稳，重心稳在十字心！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到田字格写字练习！原理是利用横中线和竖中线锁定汉字重心，不歪不斜。方法：一看笔画顺序，二贴范字慢描，三写歪可撤销还能关范字挑战！准备好了就开冲！',
  },
  math_lab: {
    id: 'math_lab',
    title: '数学原理动画实验室',
    icon: '🎬',
    questBadge: '支线任务已刷新',
    principle: {
      title: '把抽象数字变成“看得见的积木与动作”',
      summary: '一年级数学核心是【十进制】和【数形结合】：不管是凑十法、破十法、数轴跳格子还是满十进一，底层全都在玩“凑成 10”和“拆分搬家”！',
      diagramType: 'math_lab',
      formula: '看懂 10 的分合 → 拆补搬家 → 一眼心算秒出答案',
    },
    method: {
      title: '三步动画破题法',
      steps: [
        '① 先切换顶部 7 大主题，看第 1 步“怎么拆、怎么站位”',
        '② 再点「播放/下一步」盯紧移动过程（飞入、拿走、进位）',
        '③ 最后遮住答案在心里先喊出结果，再核对一步到位！',
      ],
      mnemonic: '口诀：先看动图懂道理，再动手算快如风！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到数学原理动画实验室！原理是把抽象数字变成看得见的凑十、拆分和进位动画。方法：一选主题看站位，二点下一步盯移动，三抢先口算再核对！准备好了就开冲！',
  },
  en_speak: {
    id: 'en_speak',
    title: '英语口语跟读角',
    icon: '🎤',
    questBadge: '支线任务已刷新',
    principle: {
      title: '先“输入听音”再“输出张嘴”，耳朵带动嘴巴',
      summary: '学英语口语就像学唱新歌：先用耳朵把节奏、重音和尾音记进脑袋，再大声模仿出来，口腔肌肉记住发声位置就越来越地道！',
      diagramType: 'en_speak',
      formula: '听原音抓重音 → 慢速听细节 → 自信大声跟读',
    },
    method: {
      title: '三步魔性跟读法',
      steps: [
        '① 先点【正常】听整词节奏，听不清再点【慢速】拆开听',
        '② 嘴巴张大跟着轻读 2 遍，注意结尾音不要吞掉',
        '③ 点【开始跟读】大声说出单词或句子，敢说就是满分！',
      ],
      mnemonic: '口诀：多听两遍抓重音，张大嘴巴不害羞！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到英语口语跟读角！原理是耳朵先记住重音和节奏，再带动嘴巴模仿。方法：一听正常再听慢速，二跟着轻读两遍，三点麦克风自信大声读出来！准备好了就开冲！',
  },
  en_trace: {
    id: 'en_trace',
    title: '英语四线三格写字',
    icon: '✍️',
    questBadge: '支线任务已刷新',
    principle: {
      title: '四条线组成三间格：上格、中格、下格',
      summary: '每个英文字母都有专属楼层！小写主体稳稳坐在中格，有高尾巴的（如 b/d/h/l）伸上格，有长尾巴的（如 g/p/y）垂下格，所有字母都要踩紧第三条红基线。',
      diagramType: 'en_trace',
      formula: '顶线(蓝) · 中线(虚) · 基线(红·必踩) · 底线(蓝)',
    },
    method: {
      title: '三步格线定位法',
      steps: [
        '① 先看范字占了哪几格（大写占上+中两格，大多数小写只占中格）',
        '② 每一笔落脚都要贴紧红色第三条基线，不要漂浮在空中',
        '③ 写完点朗读听一遍单词，顺手练出“音+形”双重记忆！',
      ],
      mnemonic: '口诀：上格高、中格胖、下格长尾巴，红线踩得稳当当！',
    },
    ctaText: '懂了！接任务开冲 →',
    speakText: '欢迎来到英语四线三格写字！原理是四条线分成上中下三格，每个字母都有专属楼层，脚要踩紧第三条红基线。方法：一看占格，二踩红线描范字，三边写边读！准备好了就开冲！',
  },
};

function getMiniGameBriefing(drillType) {
  return MINI_GAME_BRIEFINGS[drillType] || null;
}

function renderBriefingDiagramHtml(diagramType) {
  if (diagramType === 'cn_blend') {
    return `<div class="npc-brief-diag diag-blend">
      <span class="bd-chip init">b 声母</span>
      <span class="bd-op">+</span>
      <span class="bd-chip final">ā 韵母+调</span>
      <span class="bd-op">→</span>
      <span class="bd-chip res">bā 八</span>
    </div>`;
  }
  if (diagramType === 'cn_trace') {
    return `<div class="npc-brief-diag diag-tianzige">
      <div class="mini-tz">
        <span class="mini-tz-h"></span>
        <span class="mini-tz-v"></span>
        <span class="mini-tz-char">日</span>
      </div>
      <div class="mini-tz-notes">
        <span>• 横中线居中</span>
        <span>• 竖中线对齐</span>
        <span>• 四周留小边</span>
      </div>
    </div>`;
  }
  if (diagramType === 'math_lab') {
    return `<div class="npc-brief-diag diag-math">
      <span class="bd-chip math-a">9</span>
      <span class="bd-op">+</span>
      <span class="bd-chip math-b">4</span>
      <span class="bd-op">→</span>
      <span class="bd-chip math-ten">10 + 3</span>
      <span class="bd-op">=</span>
      <span class="bd-chip res">13</span>
    </div>`;
  }
  if (diagramType === 'en_speak') {
    return `<div class="npc-brief-diag diag-speak">
      <span class="bd-chip init">1. 听节奏</span>
      <span class="bd-op">→</span>
      <span class="bd-chip final">2. 慢跟读</span>
      <span class="bd-op">→</span>
      <span class="bd-chip res">3. 大声说</span>
    </div>`;
  }
  if (diagramType === 'en_trace') {
    return `<div class="npc-brief-diag diag-fourline">
      <div class="mini-fl">
        <span class="fl top">上格</span>
        <span class="fl mid">中格</span>
        <span class="fl base">红基线</span>
        <span class="fl bot">下格</span>
        <span class="mini-fl-word">Aa · g</span>
      </div>
    </div>`;
  }
  return '';
}

// ==================== 5. 紧凑型 RPG NPC 任务提示栏 HTML ====================
function renderNpcBarHtml(opts) {
  const o = opts || {};
  const profile = getNpcProfile(o.themeId || 'delta');
  const expr = EXPRESSIONS.includes(o.expr) ? o.expr : 'idle';
  const badge = o.badge || profile.role;
  const text = o.text || '';
  const collapsed = Boolean(o.collapsed);
  const uid = o.uid || 'main';
  const variant = o.variant || 'bar'; // 'bar' | 'compact' | 'brief'
  const avatarSize = collapsed ? 36 : (variant === 'compact' ? 46 : 52);

  const avatarSvg = renderSquadPortraitHtml('npc', {
    expression: expr,
    size: avatarSize,
    uid,
    shape: 'circle',
    className: `npc-portrait-frame expr-${expr}`,
    alt: profile.name,
  });

  if (collapsed) {
    return `
      <aside class="npc-bar collapsed" data-npc-theme="${esc(profile.id)}" aria-label="NPC 任务提示（已收起）">
        <button type="button" class="npc-mini-expand" data-action="npc-collapse" title="展开 NPC 任务提示">
          <span class="npc-mini-av">${avatarSvg}</span>
          <span class="npc-name-chip">${esc(profile.shortName)}</span>
          <span class="npc-badge">${esc(badge)}</span>
          <span class="npc-teaser">${esc(text)}</span>
          <span class="npc-chevron">▸ 展开</span>
        </button>
      </aside>
    `;
  }

  return `
    <aside class="npc-bar variant-${esc(variant)} expr-${esc(expr)}" data-npc-theme="${esc(profile.id)}" style="--npc-accent:${profile.accent};--npc-accent2:${profile.accent2};" aria-label="NPC 任务提示">
      <button type="button" class="npc-avatar-btn" data-action="npc-shuffle" title="点我换一句台词和表情！" aria-label="点击切换 NPC 台词">
        ${avatarSvg}
      </button>
      <div class="npc-bubble-col">
        <div class="npc-meta-row">
          <span class="npc-name-chip">${esc(profile.name)}</span>
          <span class="npc-badge ${o.badgeCls || ''}">${esc(badge)}</span>
          <div class="npc-tools">
            <button type="button" class="npc-tool-btn" data-action="npc-speak" title="朗读 NPC 提示" aria-label="朗读提示"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity="0.25"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.6a9 9 0 0 1 0 12.8"/></svg></button>
            <button type="button" class="npc-tool-btn" data-action="npc-shuffle" title="换一句俏皮台词" aria-label="换一句">↻</button>
            ${o.hideCollapse ? '' : `<button type="button" class="npc-tool-btn" data-action="npc-collapse" title="收起 NPC 栏" aria-label="收起">▾</button>`}
          </div>
        </div>
        <div class="npc-bubble-text ${o.animate ? 'npc-typewriter' : ''}" data-npc-text="1">${esc(text)}</div>
      </div>
    </aside>
  `;
}

// ==================== 6. 专项小游戏「① 原理 → ② 方法 → ③ 开玩！」简报卡 HTML ====================
function renderBriefingCardHtml(drillType, opts) {
  const brief = getMiniGameBriefing(drillType);
  if (!brief) return '';
  const o = opts || {};
  const hook = pickLine('briefing', drillType, o.shuffleIdx || 0);
  const npcBar = renderNpcBarHtml({
    themeId: o.themeId,
    expr: hook.expr,
    badge: brief.questBadge,
    text: hook.text,
    variant: 'brief',
    hideCollapse: true,
    animate: Boolean(o.animate),
    uid: `brief_${drillType}`,
  });

  const stepsHtml = brief.method.steps.map((s, i) => `
    <div class="brief-step-row">
      <span class="brief-step-num">${i + 1}</span>
      <span class="brief-step-txt">${esc(s.replace(/^[①②③④⑤]\s*/, ''))}</span>
    </div>
  `).join('');

  return `
    <div class="npc-brief-card">
      ${npcBar}
      <div class="brief-section brief-principle">
        <div class="brief-sec-head">
          <span class="brief-sec-pill p1">01 · 教学原理</span>
          <strong>${esc(brief.principle.title)}</strong>
        </div>
        <p class="brief-sec-body">${esc(brief.principle.summary)}</p>
        ${renderBriefingDiagramHtml(brief.principle.diagramType)}
        <div class="brief-formula">${esc(brief.principle.formula)}</div>
      </div>
      <div class="brief-section brief-method">
        <div class="brief-sec-head">
          <span class="brief-sec-pill p2">02 · 解题/练习方法</span>
          <strong>${esc(brief.method.title)}</strong>
        </div>
        <div class="brief-steps-list">${stepsHtml}</div>
        <div class="brief-mnemonic">口诀：${esc(brief.method.mnemonic)}</div>
      </div>
      <div class="brief-cta-row">
        <button type="button" class="btn-ghost btn-sm brief-skip-btn" data-action="drill-skip">老手跳过</button>
        <button type="button" class="btn-primary brief-go-btn" data-action="drill-start">${esc(brief.ctaText)}</button>
      </div>
    </div>
  `;
}

// ==================== v7 新增：3 款 2D/3D 街机大挑战课前简报 ====================
Object.assign(MINI_GAME_BRIEFINGS, {
  eggy_runner: {
    id: 'eggy_runner',
    icon: 'RUN',
    questBadge: '2D 突防任务',
    title: '疾速突防行动',
    ctaText: '接任务出击（2D 突防）',
    speakText: '疾速突防行动开始！看清顶部题目，操控疾风切道撞破正确装甲数据门！',
    principle: {
      title: '眼脑同步 · 快速判断',
      summary: '战术跑道前方出现 3 扇装甲数据门，只有一个是正确答案！先读题锁定坐标，再操控「疾风」切道突防。',
      diagramType: 'eggy_runner',
      formula: '看顶部题目 → 锁定正确门 → 切道突防连击',
    },
    method: {
      title: '突防三步法',
      steps: [
        '先读顶部题干（可点喇叭听读音）',
        '点击赛道 / 滑屏 / 按 ← → 或 A D 切换车道',
        '撞破正确门触发连击加速，撞错也不扣星！',
      ],
      mnemonic: '眼盯题、手切道、连击加速得分高！',
    },
  },
  plant_blaster: {
    id: 'plant_blaster',
    icon: 'RADAR',
    questBadge: '2D 拦截任务',
    title: '防空雷达拦截',
    ctaText: '接任务出击（2D 雷达）',
    speakText: '防空雷达拦截已就绪！直接点击携带正确答案的铁隼靶机就能激光锁定开火！',
    principle: {
      title: '看题瞄准 · 雷达锁定',
      summary: '3 架「铁隼」巡逻靶机携带不同答案逼近防线，激光瞄准正确的那一架开火拦截！',
      diagramType: 'plant_blaster',
      formula: '读懂题干 → 点中正确靶机 → 触发高精度拦截',
    },
    method: {
      title: '拦截三步法',
      steps: [
        '看清顶部题目，找出唯一的正确靶机',
        '直接点/轻触该靶机（或按键盘 1 / 2 / 3）开炮',
        '三连击以上触发全扇区锁定加速！',
      ],
      mnemonic: '先看题、再锁定、一发入魂拿战功！',
    },
  },
  neon_rush_3d: {
    id: 'neon_rush_3d',
    icon: '3D',
    questBadge: '3D 撤离任务',
    title: '星门空投撤离',
    ctaText: '接任务出击（3D 撤离）',
    speakText: '星门空投通道已激活！左右滑屏或按方向键穿越正确的翡翠琥珀导航星门！',
    principle: {
      title: '3D 空间视角 · 轨道决策',
      summary: '操控战术突击艇在 3D 空投通道全速疾驰，左右倾斜穿越正确的加密导航星门撤离点！',
      diagramType: 'neon_rush_3d',
      formula: '盯紧 3D 星门 → 滑屏/按钮切道 → 穿门触发加速撤离',
    },
    method: {
      title: '撤离三步法',
      steps: [
        '紧盯顶部题目与前方 3 扇 3D 导航星门文字',
        '左右滑屏 / 点底部 01 02 03 / 按 ← → 切车道',
        '穿对星门触发推进加速与能量碎片！',
      ],
      mnemonic: '看远门、早变道、精准撤离拿 SSS！',
    },
  },
});

Object.assign(NPC_DIALOGUES.briefing, {
  eggy_runner: [
    { expr: 'hype', text: '疾风已就位，跑道灯全亮！看准顶部题目再变道，别闭眼冲啊！' },
    { expr: 'proud', text: '三扇数据门里只有一扇是正确坐标，稳住方向盘全速突防！' },
    { expr: 'laugh', text: '撞对加速冒火光，撞错有护盾挡一下，放心上号开飙！' },
  ],
  plant_blaster: [
    { expr: 'hype', text: '防空雷达激光炮已充能！点中携带正确答案的铁隼靶机一发拦截！' },
    { expr: 'idle', text: '情报官云雀播报：靶机靠得越近越紧张，看准坐标再开火！' },
    { expr: 'proud', text: '三连拦截直接爆金光，补给金币拿到手软！' },
  ],
  neon_rush_3d: [
    { expr: 'hype', text: '3D 星门空投通道已开机！全速巡航，看准正确星门穿过去！' },
    { expr: 'proud', text: '双色导航门立起来啦！左滑右滑切车道，顺手收集能量环！' },
    { expr: 'laugh', text: '系好战术安全带，穿对星门直接开启加速撤离模式！' },
  ],
});

// Extend diagram renderer with clean SVG previews for the 3 arcade games
const _origRenderBriefingDiagram = renderBriefingDiagramHtml;
function renderArcadeDiagramHtml(diagramType) {
  if (diagramType === 'eggy_runner') {
    return `<svg viewBox="0 0 260 66" class="brief-diagram-svg" xmlns="http://www.w3.org/2000/svg" aria-label="战术突防示意">
      <rect x="4" y="4" width="252" height="58" rx="4" fill="#080B0F" stroke="#F59E0B" stroke-width="1.4"/>
      <path d="M 88 8 L 62 58 M 172 8 L 198 58" stroke="#10B981" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="4 3"/>
      <rect x="34" y="14" width="46" height="22" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <rect x="107" y="12" width="46" height="24" rx="2" fill="#064E3B" stroke="#10B981" stroke-width="2"/>
      <rect x="180" y="14" width="46" height="22" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <text x="57" y="29" text-anchor="middle" font-size="11" font-weight="800" fill="#94A3B8">01</text>
      <text x="130" y="28" text-anchor="middle" font-size="11" font-weight="900" fill="#10B981">OK</text>
      <text x="203" y="29" text-anchor="middle" font-size="11" font-weight="800" fill="#94A3B8">03</text>
      <polygon points="130,40 120,56 140,56" fill="#161D26" stroke="#F59E0B" stroke-width="1.8"/>
    </svg>`;
  }
  if (diagramType === 'plant_blaster') {
    return `<svg viewBox="0 0 260 66" class="brief-diagram-svg" xmlns="http://www.w3.org/2000/svg" aria-label="雷达拦截示意">
      <rect x="4" y="4" width="252" height="58" rx="4" fill="#07120E" stroke="#10B981" stroke-width="1.4"/>
      <circle cx="130" cy="54" r="38" fill="none" stroke="#10B981" stroke-opacity="0.25" stroke-width="1"/>
      <rect x="44" y="12" width="36" height="18" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <rect x="112" y="10" width="36" height="20" rx="2" fill="#064E3B" stroke="#F59E0B" stroke-width="2"/>
      <rect x="180" y="12" width="36" height="18" rx="2" fill="#10151C" stroke="#64748B" stroke-width="1.4"/>
      <text x="130" y="24" text-anchor="middle" font-size="10" font-weight="900" fill="#FDE68A">LOCK</text>
      <line x1="130" y1="45" x2="130" y2="30" stroke="#F59E0B" stroke-width="2" stroke-dasharray="3 3"/>
      <rect x="116" y="46" width="28" height="10" rx="2" fill="#161D26" stroke="#10B981" stroke-width="1.5"/>
    </svg>`;
  }
  if (diagramType === 'neon_rush_3d') {
    return `<svg viewBox="0 0 260 66" class="brief-diagram-svg" xmlns="http://www.w3.org/2000/svg" aria-label="星门空投撤离示意">
      <rect x="4" y="4" width="252" height="58" rx="4" fill="#04060A" stroke="#10B981" stroke-width="1.4"/>
      <circle cx="130" cy="18" r="7" fill="#064E3B" stroke="#10B981" stroke-width="1.6"/>
      <line x1="108" y1="18" x2="152" y2="18" stroke="#F59E0B" stroke-width="2"/>
      <path d="M 130 18 L 28 58 M 130 18 L 232 58" stroke="#10B981" stroke-opacity="0.35" stroke-width="1.2"/>
      <rect x="52" y="26" width="40" height="18" rx="2" fill="#0D1219" stroke="#64748B" stroke-width="1.2"/>
      <rect x="110" y="25" width="40" height="20" rx="2" fill="#064E3B" stroke="#F59E0B" stroke-width="2"/>
      <rect x="168" y="26" width="40" height="18" rx="2" fill="#0D1219" stroke="#64748B" stroke-width="1.2"/>
      <text x="130" y="38" text-anchor="middle" font-size="10" font-weight="900" fill="#FDE68A">3D</text>
      <polygon points="130,47 119,58 141,58" fill="#E2E8F0" stroke="#10B981" stroke-width="1.3"/>
    </svg>`;
  }
  return _origRenderBriefingDiagram(diagramType);
}

function renderBriefingCardHtmlV7(drillType, opts) {
  const html = renderBriefingCardHtml(drillType, opts);
  if (drillType === 'eggy_runner' || drillType === 'plant_blaster' || drillType === 'neon_rush_3d') {
    const diagram = renderArcadeDiagramHtml(drillType);
    // Replace empty diagram slot right after <p class="brief-sec-body">...</p>
    return html.replace(/(<p class="brief-sec-body">[\s\S]*?<\/p>)/, `$1\n        <div class="brief-diagram">${diagram}</div>`);
  }
  return html;
}

export {
  EXPRESSIONS,
  NPC_PROFILES,
  NPC_DIALOGUES,
  MINI_GAME_BRIEFINGS,
  getNpcProfile,
  renderNpcAvatar,
  mapQuestionToHintKey,
  pickLine,
  getMiniGameBriefing,
  renderArcadeDiagramHtml as renderBriefingDiagramHtml,
  renderNpcBarHtml,
  renderBriefingCardHtmlV7 as renderBriefingCardHtml,
};

export const NPC_API = {
  EXPRESSIONS,
  NPC_PROFILES,
  NPC_DIALOGUES,
  MINI_GAME_BRIEFINGS,
  getNpcProfile,
  renderNpcAvatar,
  mapQuestionToHintKey,
  pickLine,
  getMiniGameBriefing,
  renderBriefingDiagramHtml: renderArcadeDiagramHtml,
  renderNpcBarHtml,
  renderBriefingCardHtml: renderBriefingCardHtmlV7,
};

export default NPC_API;
