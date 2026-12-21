/**
 * 《羊城小状元：早茶闯关记》v2 广州新教材全单元题库与配置
 * 对齐 2024–2026 新课标：
 * - 语文：新统编版（部编版）一年级上册(8单元) + 下册(8单元)
 * - 数学：新人教版一年级上册(数学游戏+5单元) + 下册(6单元) + 钟表趣味拓展
 * - 英语：广州出版社《英语口语》上册(U1-U6) + 下册(已核实核心单元 U3-U6)
 */
(function (root) {
  'use strict';

  const BALANCE = {
    version: 3,
    difficulties: {
      easy: { label: '入门', desc: '每次 6 题 · 轻松闯关', roundLength: 6, unitLength: 6, starsPerCorrect: 1, comboBonusAt: 3 },
      normal: { label: '进阶', desc: '每次 8 题 · 稳步提升', roundLength: 8, unitLength: 8, starsPerCorrect: 1, comboBonusAt: 3 },
      challenge: { label: '挑战', desc: '每次 10 题 · 双倍星星', roundLength: 10, unitLength: 10, starsPerCorrect: 2, comboBonusAt: 3 },
    },
    retryDelayQuestions: 2,
    maxHistoryEntries: 5,
    economy: {
      startingCoins: 25,
      starCoins: { 0: 10, 1: 20, 2: 35, 3: 60 },
      comboCoinStep: 3,
      comboCoinReward: 10,
      firstClearBonus: 40,
      singlePackCost: 50,
      fivePackCost: 200,
      dupRefund: { R: 10, SR: 25, SSR: 60, UR: 120 },
      rarityWeights: [
        { rarity: 'R', weight: 60 },
        { rarity: 'SR', weight: 28 },
        { rarity: 'SSR', weight: 9 },
        { rarity: 'UR', weight: 3 },
      ],
      srPlusWeights: [
        { rarity: 'SR', weight: 70 },
        { rarity: 'SSR', weight: 22.5 },
        { rarity: 'UR', weight: 7.5 },
      ],
    },
    badges: [
      { id: 'first_star', icon: '🌸', name: '木棉新星', desc: '完成第 1 题' },
      { id: 'first_run', icon: '🏆', name: '早茶小客官', desc: '完成第 1 局闯关' },
      { id: 'streak_3', icon: '🔥', name: '三连小火苗', desc: '连续答对 3 题' },
      { id: 'streak_5', icon: '⚡', name: '五连小天才', desc: '连续答对 5 题' },
      { id: 'streak_8', icon: '👑', name: '十项全能王', desc: '连续答对 8 题' },
      { id: 'cn_5', icon: '🥟', name: '早茶识字星', desc: '累计答对 5 道语文题' },
      { id: 'cn_15', icon: '📜', name: '小小木棉诗人', desc: '累计答对 15 道语文题' },
      { id: 'math_5', icon: '🚂', name: '点心凑十手', desc: '累计答对 5 道数学题' },
      { id: 'math_15', icon: '🧮', name: '珠江神算子', desc: '累计答对 15 道数学题' },
      { id: 'en_5', icon: '🎈', name: '气球英语星', desc: '累计答对 5 道英语题' },
      { id: 'en_15', icon: '🌍', name: '羊城小翻译', desc: '累计答对 15 道英语题' },
      { id: 'all_round', icon: '🐐', name: '羊城小状元', desc: '单局正确率 ≥ 85% 且答对 ≥ 6 题' },
    ],
  };

  // ==================== 四级课程导航元数据 ====================
  const GRADES = [
    { id: 1, label: '一年级', sub: '广州新教材 · 39 个单元', icon: '🌱', unlocked: true, accent: '#e5534b' },
    { id: 2, label: '二年级', sub: '即将上线', icon: '🌿', unlocked: false, accent: '#1e9e75' },
    { id: 3, label: '三年级', sub: '即将上线', icon: '🌻', unlocked: false, accent: '#f5a623' },
    { id: 4, label: '四年级', sub: '即将上线', icon: '🚀', unlocked: false, accent: '#2c7be5' },
    { id: 5, label: '五年级', sub: '即将上线', icon: '🧭', unlocked: false, accent: '#8e63d2' },
    { id: 6, label: '六年级', sub: '即将上线', icon: '🎓', unlocked: false, accent: '#ec6fa9' },
  ];

  const SEMESTERS = [
    { id: '1A', label: '上册（第一学期）', short: '上册', icon: '📘', desc: '秋季新学期 · 打牢基础启程' },
    { id: '1B', label: '下册（第二学期）', short: '下册', icon: '📙', desc: '春季新学期 · 进阶挑战冲刺' },
  ];

  const SUBJECTS = [
    {
      id: 'cn',
      name: '语文',
      textbook: '新统编版',
      icon: '🥟',
      tagline: '拼音 · 识字 · 古诗 · 课文阅读',
      theme: 'cn',
      accent: '#d98a00',
    },
    {
      id: 'math',
      name: '数学',
      textbook: '新人教版',
      icon: '🚂',
      tagline: '方位 · 凑十 · 图形 · 欢乐购物街',
      theme: 'math',
      accent: '#15845f',
    },
    {
      id: 'en',
      name: '英语',
      textbook: '广州出版社《英语口语》',
      icon: '🎈',
      tagline: '听音 · 口语情境 · 房间捉迷藏',
      theme: 'en',
      accent: '#1f64c7',
    },
  ];

  // ==================== 盲盒卡册系列（3 系列 × 8 张 = 24 张原创卡） ====================
  const CARD_SERIES = [
    {
      id: 'egg',
      name: 'Q萌派对卡包',
      short: 'Q萌派对',
      icon: '🥚',
      desc: '圆滚滚的派对萌蛋小伙伴，戴帽踏浪闪亮登场！',
      packColor: 'linear-gradient(145deg, #ffe066 0%, #ff9f43 52%, #ff6b9d 100%)',
      accent: '#ff8a00',
    },
    {
      id: 'hero',
      name: '光之英雄卡包',
      short: '光之英雄',
      icon: '⚡',
      desc: '胸口能量核心熠熠生辉，守护羊城的几何光之巨人！',
      packColor: 'linear-gradient(145deg, #4facfe 0%, #5e60ce 55%, #f72585 100%)',
      accent: '#3b82f6',
    },
    {
      id: 'tactical',
      name: '战术先锋道具包',
      short: '战术先锋',
      icon: '🛰️',
      desc: '炫酷未来探索装备与荣耀徽章，开启智慧补给箱！',
      packColor: 'linear-gradient(145deg, #2ec4b6 0%, #1d3557 55%, #457b9d 100%)',
      accent: '#0f766e',
    },
  ];

  const CARDS = [
    // Q萌派对 (egg): 3 R, 3 SR, 1 SSR, 1 UR
    { id: 'egg_r1', series: 'egg', rarity: 'R', name: '活力小蛋仔', title: '晨跑加油官', flavor: '每天早上系好头带，喊着“冲呀”去上一年级！' },
    { id: 'egg_r2', series: 'egg', rarity: 'R', name: '草莓奶盖蛋', title: '甜品小队长', flavor: '头顶粉色奶盖配彩糖，答对一题就笑弯了眼。' },
    { id: 'egg_r3', series: 'egg', rarity: 'R', name: '早茶虾饺蛋', title: '羊城小食客', flavor: '戴着竹蒸笼小帽子，走过珠江边散发暖暖香气。' },
    { id: 'egg_sr1', series: 'egg', rarity: 'SR', name: '滑板闪电蛋', title: '酷炫追风侠', flavor: '踩着霓虹滑板稳稳漂移，连击三题也不晃！' },
    { id: 'egg_sr2', series: 'egg', rarity: 'SR', name: '星夜画家蛋', title: '调色魔法师', flavor: '贝雷帽下藏着灵感，用星星画笔涂满整张答卷。' },
    { id: 'egg_sr3', series: 'egg', rarity: 'SR', name: '派对DJ蛋', title: '节拍小达人', flavor: '戴上大耳机打起节拍，把背课文变成蹦迪歌！' },
    { id: 'egg_ssr1', series: 'egg', rarity: 'SSR', name: '皇冠金蛋仔', title: '闪耀满分王', flavor: '通体洒满星光金粉，只有认真闯关的小状元才能遇见！' },
    { id: 'egg_ur1', series: 'egg', rarity: 'UR', name: '彩虹极光蛋皇', title: '传说级派对星主', flavor: '身披七彩极光披风与小羽翼，点亮整座羊城夜空！' },

    // 光之英雄 (hero): 3 R, 3 SR, 1 SSR, 1 UR
    { id: 'hero_r1', series: 'hero', rarity: 'R', name: '晨光守卫', title: '初晓之光', flavor: '胸前蓝色核心温暖闪烁，默默守护每一张课桌。' },
    { id: 'hero_r2', series: 'hero', rarity: 'R', name: '疾风飞羽', title: '云端斥候', flavor: '双肩舒展几何光翼，解题速度像风一样轻盈。' },
    { id: 'hero_r3', series: 'hero', rarity: 'R', name: '赤焰勇者', title: '热血先锋', flavor: '遇上难题绝不退缩，点燃胸口赤红勇气勋章！' },
    { id: 'hero_sr1', series: 'hero', rarity: 'SR', name: '星芒雷霆', title: '闪电护卫', flavor: '紫金护甲映出星轨，每答对一道题便充能一格！' },
    { id: 'hero_sr2', series: 'hero', rarity: 'SR', name: '潮汐波光', title: '珠江水灵', flavor: '周身环绕清澈水环，冷静细心算出每一道凑十题。' },
    { id: 'hero_sr3', series: 'hero', rarity: 'SR', name: '木棉赤光', title: '羊城花卫', flavor: '手握木棉花瓣光盾，把广州春天的力量带进考场。' },
    { id: 'hero_ssr1', series: 'hero', rarity: 'SSR', name: '曜金破晓者', title: '耀眼旭日之翼', flavor: '背后绽放璀璨日轮光羽，驱散一切小粗心！' },
    { id: 'hero_ur1', series: 'hero', rarity: 'UR', name: '极光银河尊', title: '传说级宇宙光神', flavor: '菱形星核牵引银河光环，见证小状元的每一次飞跃！' },

    // 战术先锋 (tactical): 3 R, 3 SR, 1 SSR, 1 UR
    { id: 'tac_r1', series: 'tactical', rarity: 'R', name: '夜视探索镜', title: '细心观察器', flavor: '戴上青光护目镜，拼音声调的细微差别一眼看穿！' },
    { id: 'tac_r2', series: 'tactical', rarity: 'R', name: '侦察迷你机', title: '小巧飞行员', flavor: '四旋翼嗡嗡巡航，替你把错题提前扫描出来。' },
    { id: 'tac_r3', series: 'tactical', rarity: 'R', name: '加密对讲机', title: '英语小频段', flavor: '滴滴两声连线好友，用清晰发音互道 Good morning!' },
    { id: 'tac_sr1', series: 'tactical', rarity: 'SR', name: '黄金通行卡', title: '智慧密钥', flavor: '镌刻全息防伪条纹，刷开知识宝库的神秘大门！' },
    { id: 'tac_sr2', series: 'tactical', rarity: 'SR', name: '霓虹补给箱', title: '惊喜能量舱', flavor: '缝隙透出翡翠微光，里面装满鼓励与闯关币。' },
    { id: 'tac_sr3', series: 'tactical', rarity: 'SR', name: '全息罗盘仪', title: '方位领航腕表', flavor: '上下前后左右全掌握，校园寻宝从不迷路。' },
    { id: 'tac_ssr1', series: 'tactical', rarity: 'SSR', name: '先锋荣耀章', title: '满星勋章', flavor: '金蓝羽翼托起五芒核心，颁给坚持完成挑战的你！' },
    { id: 'tac_ur1', series: 'tactical', rarity: 'UR', name: '钻石核心匣', title: '传说级星辰秘宝', flavor: '悬浮于装甲光框中的彩虹棱晶，凝聚全部专注力！' },
  ];

  // ==================== 单元地图清单 ====================
  const UNITS = [
    // 语文 1A（新统编版）
    { id: 'cn_1a_u1', subject: 'cn', semester: '1A', code: '识字一', title: '天地人·日月山川', icon: '⛰️', desc: '天地人、金木水火土、口耳目手足、日月山川' },
    { id: 'cn_1a_u2', subject: 'cn', semester: '1A', code: '拼音一', title: '单韵母与 bpmf dtnl', icon: '🔤', desc: 'a o e、i u ü、b p m f、d t n l 声调' },
    { id: 'cn_1a_u3', subject: 'cn', semester: '1A', code: '拼音二', title: '声母平翘舌', icon: '🗣️', desc: 'g k h、j q x、z c s、zh ch sh r、y w' },
    { id: 'cn_1a_u4', subject: 'cn', semester: '1A', code: '拼音三', title: '复韵母与前后鼻音', icon: '🎵', desc: 'ai ei ui、ao ou iu、ie üe er、an en、ang eng' },
    { id: 'cn_1a_u5', subject: 'cn', semester: '1A', code: '阅读五', title: '秋天·江南·四季', icon: '🪷', desc: '秋天、江南、雪地里的小画家、四季' },
    { id: 'cn_1a_u6', subject: 'cn', semester: '1A', code: '识字六', title: '对韵歌·日月明', icon: '🎒', desc: '对韵歌、日月明、小书包、升国旗' },
    { id: 'cn_1a_u7', subject: 'cn', semester: '1A', code: '阅读七', title: '小小的船·影子', icon: '🌙', desc: '小小的船、影子、两件宝' },
    { id: 'cn_1a_u8', subject: 'cn', semester: '1A', code: '阅读八', title: '比尾巴·乌鸦喝水', icon: '🐦', desc: '比尾巴、乌鸦喝水、雨点儿' },
    // 语文 1B（新统编版）
    { id: 'cn_1b_u1', subject: 'cn', semester: '1B', code: '识字一', title: '小青蛙·猜字谜', icon: '🐸', desc: '春夏秋冬、姓氏歌、青字族辨析、猜字谜' },
    { id: 'cn_1b_u2', subject: 'cn', semester: '1B', code: '阅读二', title: '吃水不忘挖井人', icon: '💧', desc: '吃水不忘挖井人、我多想去看看' },
    { id: 'cn_1b_u3', subject: 'cn', semester: '1B', code: '阅读三', title: '小公鸡和小鸭子', icon: '🦆', desc: '小公鸡和小鸭子、树和喜鹊、怎么都快乐' },
    { id: 'cn_1b_u4', subject: 'cn', semester: '1B', code: '阅读四', title: '静夜思·端午粽', icon: '🌕', desc: '静夜思、夜色、端午粽' },
    { id: 'cn_1b_u5', subject: 'cn', semester: '1B', code: '识字五', title: '古对今·人之初', icon: '📜', desc: '动物儿歌、古对今、操场上、人之初' },
    { id: 'cn_1b_u6', subject: 'cn', semester: '1B', code: '阅读六', title: '池上·小池·荷叶', icon: '🌿', desc: '池上、小池、浪花、荷叶圆圆、要下雨了' },
    { id: 'cn_1b_u7', subject: 'cn', semester: '1B', code: '阅读七', title: '文具的家·一分钟', icon: '✏️', desc: '文具的家、一分钟、动物王国开大会、小猴子下山' },
    { id: 'cn_1b_u8', subject: 'cn', semester: '1B', code: '阅读八', title: '棉花姑娘·咕咚', icon: '🦎', desc: '棉花姑娘、咕咚、小壁虎借尾巴' },

    // 数学 1A（新人教版）
    { id: 'math_1a_u0', subject: 'math', semester: '1A', code: '数学游戏', title: '教室找一找（方位）', icon: '🧭', desc: '上下、前后、左右，校园与教室空间感' },
    { id: 'math_1a_u1', subject: 'math', semester: '1A', code: '第一单元', title: '5 以内分与合和加减', icon: '🍓', desc: '数一数、比大小、5 以内分与合与加减法' },
    { id: 'math_1a_u2', subject: 'math', semester: '1A', code: '第二单元', title: '6~10 认识和加减', icon: '🥟', desc: '十格点心盘、6~10 凑十与加减法' },
    { id: 'math_1a_u3', subject: 'math', semester: '1A', code: '第三单元', title: '认识立体图形', icon: '📦', desc: '长方体、正方体、圆柱、球装箱' },
    { id: 'math_1a_u4', subject: 'math', semester: '1A', code: '第四单元', title: '11~20 的认识', icon: '🥢', desc: '认识十位与个位计数器、比大小' },
    { id: 'math_1a_u5', subject: 'math', semester: '1A', code: '第五单元', title: '20 以内进位加法', icon: '🚂', desc: '互动黄金凑十蒸笼，学懂凑十法' },
    // 数学 1B（新人教版）
    { id: 'math_1b_u1', subject: 'math', semester: '1B', code: '第一单元', title: '认识平面图形', icon: '🔺', desc: '长方形、正方形、三角形、圆、平行四边形' },
    { id: 'math_1b_u2', subject: 'math', semester: '1B', code: '第二单元', title: '20 以内退位减法', icon: '🍰', desc: '破十法与想加算减' },
    { id: 'math_1b_u3', subject: 'math', semester: '1B', code: '第三单元', title: '100 以内数的认识', icon: '🔢', desc: '几十几的组成、数位与鳄鱼比大小' },
    { id: 'math_1b_u4', subject: 'math', semester: '1B', code: '第四单元', title: '100 以内口算加减', icon: '⚡', desc: '整十数加减一位数与整十数' },
    { id: 'math_1b_u5', subject: 'math', semester: '1B', code: '第五单元', title: '100 以内笔算加减', icon: '🧮', desc: '两位数对齐个位十位计算' },
    { id: 'math_1b_u6', subject: 'math', semester: '1B', code: '欢乐购物街', title: '人民币买早茶', icon: '💴', desc: '用 1元/5元/10元/20元 买点心算找零' },
    // 数学 拓展趣味
    { id: 'math_extra_clock', subject: 'math', semester: '1A', code: '拓展趣味', title: '认识钟表（整点/半点）', icon: '⏰', desc: '新版已移出上册必修，保留为趣味加练', isExtra: true },

    // 英语 1A（广州出版社《英语口语》）
    { id: 'en_1a_u1', subject: 'en', semester: '1A', code: 'Unit 1', title: "Hello, I'm Andy", icon: '👋', desc: '打招呼、问好与自我介绍' },
    { id: 'en_1a_u2', subject: 'en', semester: '1A', code: 'Unit 2', title: 'I Have a New Bag', icon: '🎒', desc: '文具单词与拥有表达' },
    { id: 'en_1a_u3', subject: 'en', semester: '1A', code: 'Unit 3', title: 'Count from One to Ten', icon: '🔟', desc: '英语数字 1 到 10' },
    { id: 'en_1a_u4', subject: 'en', semester: '1A', code: 'Unit 4', title: 'I Like Green', icon: '🎨', desc: '颜色单词与表达喜好' },
    { id: 'en_1a_u5', subject: 'en', semester: '1A', code: 'Unit 5', title: "Here's My Scooter", icon: '🛴', desc: '玩具单词与分享表达' },
    { id: 'en_1a_u6', subject: 'en', semester: '1A', code: 'Unit 6', title: 'I Can Jump', icon: '🤸', desc: '动作词汇与 I can... 句型' },
    // 英语 1B（广州出版社《英语口语》已核实核心单元 U3–U6）
    { id: 'en_1b_u3', subject: 'en', semester: '1B', code: 'Unit 3', title: 'This Is My Room', icon: '🛏️', desc: '房间家具 + in / on / under / behind 捉迷藏' },
    { id: 'en_1b_u4', subject: 'en', semester: '1B', code: 'Unit 4', title: 'What Do You See?', icon: '🐸', desc: '观察小动物与特征形容词' },
    { id: 'en_1b_u5', subject: 'en', semester: '1B', code: 'Unit 5', title: 'I Want a Pet', icon: '🐱', desc: '宠物单词与表达愿望' },
    { id: 'en_1b_u6', subject: 'en', semester: '1B', code: 'Unit 6', title: 'I Want an Ice-cream!', icon: '🍦', desc: '食物饮料与礼貌点单' },
  ];

  // ==================== 语文题库（按单元归档） ====================
  const CN_BANK = [
    // cn_1a_u1 识字一
    { unit: 'cn_1a_u1', tag: '天地人', prompt: '「天」的反义词是谁？', big: '天 ↔ ?', emoji: '🌤️', ans: '地', opts: ['地', '人', '你', '我'], hint: '头顶是天，脚下是地', speak: '天的反义词是什么' },
    { unit: 'cn_1a_u1', tag: '金木水火土', prompt: '一二三四五，金木水火 ___。', big: '金木水火（  ）', emoji: '🌱', ans: '土', opts: ['土', '石', '风', '雨'], hint: '五行：金木水火土', speak: '一二三四五，金木水火什么' },
    { unit: 'cn_1a_u1', tag: '口耳目手足', prompt: '哪个部位用来「看」书？', big: '👀 看', emoji: '📖', ans: '目', opts: ['目', '耳', '口', '足'], hint: '目就是眼睛，耳是耳朵，足是脚', speak: '哪个部位用来看书' },
    { unit: 'cn_1a_u1', tag: '口耳目手足', prompt: '「站如松，坐如钟，行如 ___」', big: '行如（  ）', emoji: '🌬️', ans: '风', opts: ['风', '山', '水', '火'], hint: '走路要像风一样轻快挺拔', speak: '站如松，坐如钟，行如什么' },
    { unit: 'cn_1a_u1', tag: '日月山川', prompt: '「日」的正确拼音是？', big: '日', emoji: '☀️', ans: 'rì', opts: ['rì', 'lì', 'rí', 'rǐ'], hint: '卷舌音 r，第四声', speak: '日' },
    { unit: 'cn_1a_u1', tag: '日月山川', prompt: '「山」的正确拼音是？', big: '山', emoji: '⛰️', ans: 'shān', opts: ['shān', 'sān', 'shán', 'shǎn'], hint: '翘舌音 sh，第一声', speak: '山' },
    { unit: 'cn_1a_u1', tag: '日月山川', prompt: '「水」的正确拼音是？', big: '水', emoji: '💧', ans: 'shuǐ', opts: ['shuǐ', 'suǐ', 'shuí', 'shuì'], hint: '翘舌音 sh，第三声', speak: '水' },
    { unit: 'cn_1a_u1', tag: '日月山川', prompt: '「火」的正确拼音是？', big: '火', emoji: '🔥', ans: 'huǒ', opts: ['huǒ', 'huō', 'huó', 'huò'], hint: '第三声，先降后升', speak: '火' },

    // cn_1a_u2 拼音一
    { unit: 'cn_1a_u2', tag: '单韵母', prompt: '哪个是单韵母 `ü` 的正确声调标法？', big: 'y + ü = ?', emoji: '🐟', ans: 'yu', opts: ['yu', 'yü', 'yi', 'wu'], hint: '小 ü 见到大 y，擦掉眼泪去掉两点', speak: '小鱼的 yu 怎么拼' },
    { unit: 'cn_1a_u2', tag: '声母 bpmf', prompt: '「妈」的正确拼音是？', big: '妈', emoji: '👩', ans: 'mā', opts: ['mā', 'má', 'mǎ', 'mà'], hint: '声母 m，第一声', speak: '妈' },
    { unit: 'cn_1a_u2', tag: '声母 bpmf', prompt: '「爸」的正确拼音是？', big: '爸', emoji: '👨', ans: 'bà', opts: ['bà', 'pà', 'bā', 'bǎ'], hint: '声母 b 不送气，第四声', speak: '爸' },
    { unit: 'cn_1a_u2', tag: '声母 dtnl', prompt: '「马」的正确拼音是？', big: '马', emoji: '🐴', ans: 'mǎ', opts: ['mǎ', 'mā', 'má', 'mà'], hint: '第三声拐弯读', speak: '马' },
    { unit: 'cn_1a_u2', tag: '声母 dtnl', prompt: '「你」的声母是？', big: 'nǐ → 声母？', emoji: '🧒', ans: 'n', opts: ['n', 'l', 'm', 't'], hint: '鼻音 n，捏鼻子发不出清音', speak: '你的声母是什么' },
    { unit: 'cn_1a_u2', tag: '声母 dtnl', prompt: '「路」的声母是？', big: 'lù → 声母？', emoji: '🛣️', ans: 'l', opts: ['l', 'n', 'd', 't'], hint: '边音 l，小路弯弯', speak: '路的声母是什么' },
    { unit: 'cn_1a_u2', tag: '声母 bpmf', prompt: '「佛」和「父」相同的声母是？', big: 'fú / fù', emoji: '✨', ans: 'f', opts: ['f', 'b', 'p', 'm'], hint: '上牙轻咬下唇发 f', speak: 'fú 和 fù 相同的声母' },

    // cn_1a_u3 拼音二
    { unit: 'cn_1a_u3', tag: '声母 jqx', prompt: '小 ü 见到 j q x，拼成正确的音节是？', big: 'j + ü = ?', emoji: '🍊', ans: 'ju', opts: ['ju', 'jü', 'qu', 'xu'], hint: 'j q x 真淘气，从不和 ü 在一起，见面去掉两点', speak: 'j 和 ü 拼成什么' },
    { unit: 'cn_1a_u3', tag: '平翘舌', prompt: '「竹」是平舌还是翘舌？选正确拼音：', big: '竹', emoji: '🎋', ans: 'zhú', opts: ['zhú', 'zú', 'zhǔ', 'zhù'], hint: '舌尖翘起来发 zh，第二声', speak: '竹' },
    { unit: 'cn_1a_u3', tag: '平翘舌', prompt: '「草」的正确拼音是？', big: '草', emoji: '🌱', ans: 'cǎo', opts: ['cǎo', 'chǎo', 'cáo', 'cào'], hint: '平舌音 c，第三声', speak: '草' },
    { unit: 'cn_1a_u3', tag: '平翘舌', prompt: '「手」的正确拼音是？', big: '手', emoji: '✋', ans: 'shǒu', opts: ['shǒu', 'sǒu', 'shóu', 'shòu'], hint: '翘舌音 sh，第三声', speak: '手' },
    { unit: 'cn_1a_u3', tag: '声母 gkh', prompt: '「花」的正确拼音是？', big: '花', emoji: '🌺', ans: 'huā', opts: ['huā', 'fā', 'huá', 'hā'], hint: '三拼音节 h-u-ā，木棉花开', speak: '花' },
    { unit: 'cn_1a_u3', tag: '整体认读', prompt: '「云」的正确拼音是？', big: '云', emoji: '☁️', ans: 'yún', opts: ['yún', 'yǘn', 'yǔn', 'wún'], hint: '整体认读音节 yun，第二声', speak: '云' },
    { unit: 'cn_1a_u3', tag: '整体认读', prompt: '「雨」的正确拼音是？', big: '雨', emoji: '🌧️', ans: 'yǔ', opts: ['yǔ', 'yǚ', 'yú', 'yù'], hint: '整体认读音节 yu，第三声', speak: '雨' },

    // cn_1a_u4 拼音三
    { unit: 'cn_1a_u4', tag: '复韵母', prompt: '「鸟」的正确拼音是？', big: '鸟', emoji: '🐦', ans: 'niǎo', opts: ['niǎo', 'liǎo', 'nǎo', 'niào'], hint: '声母 n + 介母 i + 韵母 ao', speak: '鸟' },
    { unit: 'cn_1a_u4', tag: '复韵母', prompt: '「秋」的正确拼音是？', big: '秋', emoji: '🍂', ans: 'qiū', opts: ['qiū', 'quī', 'qiú', 'qū'], hint: 'i 和 u 并列标在后，标在 u 上', speak: '秋' },
    { unit: 'cn_1a_u4', tag: '复韵母', prompt: '「月」的正确拼音是？', big: '月', emoji: '🌙', ans: 'yuè', opts: ['yuè', 'yüè', 'yué', 'yè'], hint: '整体认读音节 yue，第四声', speak: '月' },
    { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「风」的正确拼音是？', big: '风', emoji: '🍃', ans: 'fēng', opts: ['fēng', 'fēn', 'féng', 'hēng'], hint: '后鼻音 eng', speak: '风' },
    { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「羊」的正确拼音是？', big: '羊', emoji: '🐐', ans: 'yáng', opts: ['yáng', 'yán', 'yǎng', 'ráng'], hint: '后鼻音 ang，广州五羊', speak: '羊' },
    { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「虫」的正确拼音是？', big: '虫', emoji: '🐛', ans: 'chóng', opts: ['chóng', 'cóng', 'chón', 'zhóng'], hint: '翘舌 ch + 后鼻音 ong', speak: '虫' },
    { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「星」的正确拼音是？', big: '星', emoji: '⭐', ans: 'xīng', opts: ['xīng', 'xīn', 'qīng', 'xíng'], hint: '后鼻音 ing', speak: '星' },

    // cn_1a_u5 阅读五
    { unit: 'cn_1a_u5', tag: '《秋天》', prompt: '一群大雁往南飞，一会儿排成个“人”字，一会儿排成个“___”字。', big: '一会儿排成个（  ）字', emoji: '🦅', ans: '一', opts: ['一', '十', '大', '小'], hint: '排成“人”字和“一”字', speak: '一会儿排成个人字，一会儿排成个什么字' },
    { unit: 'cn_1a_u5', tag: '《江南》', prompt: '江南可采莲，莲叶何 ___。', big: '莲叶何（  ）', emoji: '🪷', ans: '田田', opts: ['田田', '圆圆', '红红', '大大'], hint: '荷叶一片连一片，非常茂盛', speak: '江南可采莲，莲叶何什么' },
    { unit: 'cn_1a_u5', tag: '《雪地里的小画家》', prompt: '小鸡画 ___，小狗画梅花。', big: '小鸡画（  ）', emoji: '🐥', ans: '竹叶', opts: ['竹叶', '枫叶', '月牙', '花朵'], hint: '小鸡脚印细细三条，像竹叶', speak: '小鸡画什么，小狗画梅花' },
    { unit: 'cn_1a_u5', tag: '《雪地里的小画家》', prompt: '青蛙为什么没参加？它在洞里 ___。', big: '它在洞里（  ）', emoji: '🐸', ans: '睡着啦', opts: ['睡着啦', '唱歌啦', '画画啦', '游泳啦'], hint: '冬天青蛙要冬眠睡觉呢', speak: '青蛙为什么没参加，它在洞里做什么' },
    { unit: 'cn_1a_u5', tag: '《四季》', prompt: '谷穗弯弯，他鞠着躬说：“我是 ___。”', big: '我是（  ）', emoji: '🌾', ans: '秋天', opts: ['秋天', '春天', '夏天', '冬天'], hint: '稻谷成熟弯下腰是秋天', speak: '谷穗弯弯，他说我是哪个季节' },
    { unit: 'cn_1a_u5', tag: '《咏鹅》', prompt: '鹅，鹅，鹅，曲项向天 ___。', big: '曲项向天（  ）', emoji: '🦢', ans: '歌', opts: ['歌', '波', '河', '草'], hint: '白毛浮绿水，红掌拨清波', speak: '鹅鹅鹅，曲项向天什么' },

    // cn_1a_u6 识字六
    { unit: 'cn_1a_u6', tag: '《对韵歌》', prompt: '云对雨，雪对 ___。', big: '雪对（  ）', emoji: '❄️', ans: '风', opts: ['风', '花', '树', '水'], hint: '山清对水秀，柳绿对桃红', speak: '云对雨，雪对什么' },
    { unit: 'cn_1a_u6', tag: '《对韵歌》', prompt: '山清对水秀，柳绿对 ___。', big: '柳绿对（  ）', emoji: '🌸', ans: '桃红', opts: ['桃红', '花香', '白云', '春风'], hint: '颜色对颜色：绿对红', speak: '山清对水秀，柳绿对什么' },
    { unit: 'cn_1a_u6', tag: '《日月明》', prompt: '日月 ___，田力男。', big: '日 + 月 = ?', emoji: '☀️', ans: '明', opts: ['明', '林', '众', '森'], hint: '太阳和月亮加在一起特别明亮', speak: '日加月等于什么字' },
    { unit: 'cn_1a_u6', tag: '《日月明》', prompt: '三人 ___，三木森。', big: '人 + 人 + 人 = ?', emoji: '👨‍👩‍👧', ans: '众', opts: ['众', '从', '双', '明'], hint: '三个人表示人很多', speak: '三个人组成什么字' },
    { unit: 'cn_1a_u6', tag: '《小书包》', prompt: '选对量词：一 ___ 课本。', big: '一（  ）课本', emoji: '📘', ans: '本', opts: ['本', '支', '把', '条'], hint: '书本用量词“本”', speak: '一什么课本' },
    { unit: 'cn_1a_u6', tag: '《升国旗》', prompt: '五星红旗，我们的 ___。', big: '我们的（  ）', emoji: '🚩', ans: '国旗', opts: ['国旗', '书包', '学校', '老师'], hint: '升国旗时要立正敬礼', speak: '五星红旗，我们的什么' },

    // cn_1a_u7 阅读七
    { unit: 'cn_1a_u7', tag: '《小小的船》', prompt: '弯弯的 ___ 小小的船。', big: '弯弯的（  ）', emoji: '🌙', ans: '月儿', opts: ['月儿', '云儿', '星儿', '花儿'], hint: '两头尖尖的弯月亮像小船', speak: '弯弯的什么小小的船' },
    { unit: 'cn_1a_u7', tag: '《影子》', prompt: '影子在前，影子在后，影子常常跟着我，就像一条小 ___。', big: '像一条（  ）', emoji: '🐕', ans: '小黑狗', opts: ['小黑狗', '小白兔', '小金鱼', '小花猫'], hint: '黑黑的影子总跟着走', speak: '影子常常跟着我，就像一条什么' },
    { unit: 'cn_1a_u7', tag: '《两件宝》', prompt: '人有两件宝，双手和 ___。', big: '双手和（  ）', emoji: '🧠', ans: '大脑', opts: ['大脑', '双脚', '眼睛', '耳朵'], hint: '双手会做工，大脑会思考', speak: '人有两件宝，双手和什么' },
    { unit: 'cn_1a_u7', tag: '反义词', prompt: '「前」的反义词是谁？', big: '前 ↔ ?', emoji: '👣', ans: '后', opts: ['后', '左', '右', '上'], hint: '前面和后面', speak: '前的反义词是什么' },
    { unit: 'cn_1a_u7', tag: '反义词', prompt: '「左」的反义词是谁？', big: '左 ↔ ?', emoji: '🙌', ans: '右', opts: ['右', '前', '下', '外'], hint: '左手和右手', speak: '左的反义词是什么' },
    { unit: 'cn_1a_u7', tag: '量词', prompt: '一 ___ 星星闪呀闪。', big: '一（  ）星星', emoji: '⭐', ans: '颗', opts: ['颗', '本', '条', '头'], hint: '圆圆小小的用“颗”', speak: '一什么星星' },

    // cn_1a_u8 阅读八
    { unit: 'cn_1a_u8', tag: '《比尾巴》', prompt: '谁的尾巴好像一把伞？', big: '尾巴像一把伞 ☂️', emoji: '🐿️', ans: '松鼠', opts: ['松鼠', '猴子', '兔子', '公鸡'], hint: '松鼠大尾巴毛茸茸像降落伞', speak: '谁的尾巴好像一把伞' },
    { unit: 'cn_1a_u8', tag: '《比尾巴》', prompt: '谁的尾巴长？谁的尾巴短？', big: '猴子尾巴（  ）', emoji: '🐒', ans: '长', opts: ['长', '短', '扁', '弯'], hint: '小猴子尾巴长长的可以倒挂树枝', speak: '猴子的尾巴是长还是短' },
    { unit: 'cn_1a_u8', tag: '《乌鸦喝水》', prompt: '乌鸦把一颗颗 ___ 放进瓶子里，水就升高了。', big: '放进（  ）', emoji: '🐦‍⬛', ans: '小石子', opts: ['小石子', '小树叶', '小花瓣', '小羽毛'], hint: '小石子沉到水底把水顶上来', speak: '乌鸦把什么放进瓶子里' },
    { unit: 'cn_1a_u8', tag: '《雨点儿》', prompt: '「数」在「数不清」里怎么读？', big: '数不清', emoji: '🌧️', ans: 'shǔ', opts: ['shǔ', 'shù', 'sǔ', 'zhǔ'], hint: '数东西读第三声 shǔ', speak: '数不清的数怎么读' },
    { unit: 'cn_1a_u8', tag: '量词', prompt: '选对量词：一 ___ 小鸟。', big: '一（  ）小鸟', emoji: '🐦', ans: '只', opts: ['只', '头', '把', '双'], hint: '小鸟、小猫常用“只”', speak: '一什么小鸟' },
    { unit: 'cn_1a_u8', tag: '反义词', prompt: '「长」的反义词是谁？', big: '长 ↔ ?', emoji: '🦒', ans: '短', opts: ['短', '小', '少', '矮'], hint: '猴子尾巴长，兔子尾巴短', speak: '长的反义词是什么' },

    // cn_1b_u1 下册 识字一（小青蛙青字族是广州期末必考！）
    { unit: 'cn_1b_u1', tag: '《小青蛙》青字族', prompt: '河水 ___ ___ 天气 ___。', big: '河水（  ）（  ）', emoji: '💧', ans: '清清', opts: ['清清', '晴晴', '情情', '请请'], hint: '三点水氵跟水有关，所以是“清”', speak: '河水什么清，用哪个字' },
    { unit: 'cn_1b_u1', tag: '《小青蛙》青字族', prompt: '今天太阳出来了，天气真 ___！', big: '天气（  ）', emoji: '☀️', ans: '晴', opts: ['晴', '清', '情', '请'], hint: '日字旁跟太阳有关，是“晴”', speak: '天气晴朗用哪个晴' },
    { unit: 'cn_1b_u1', tag: '《小青蛙》青字族', prompt: '___ 问去珠江边怎么走？', big: '（  ）问', emoji: '🙋', ans: '请', opts: ['请', '清', '晴', '情'], hint: '言字旁讠跟说话有关，是“请”', speak: '请问用哪个请' },
    { unit: 'cn_1b_u1', tag: '《小青蛙》青字族', prompt: '做好事，好心 ___。', big: '好心（  ）', emoji: '❤️', ans: '情', opts: ['情', '请', '清', '晴'], hint: '竖心旁忄跟心情有关，是“情”', speak: '好心情用哪个情' },
    { unit: 'cn_1b_u1', tag: '《猜字谜》', prompt: '左边绿，右边红，左右相遇起凉风。（打一字）', big: '禾 + 火 = ?', emoji: '🍂', ans: '秋', opts: ['秋', '春', '夏', '冬'], hint: '禾苗绿、火是红，合起来是“秋”', speak: '禾加火是什么字' },
    { unit: 'cn_1b_u1', tag: '《春夏秋冬》', prompt: '池草青，山花红，鱼出 ___，鸟入林。', big: '鱼出（  ）', emoji: '🐟', ans: '水', opts: ['水', '山', '风', '雨'], hint: '小鱼儿在水里游出来', speak: '鱼出什么，鸟入林' },

    // cn_1b_u2 下册 阅读二
    { unit: 'cn_1b_u2', tag: '《吃水不忘挖井人》', prompt: '喝水的时候，我们要记住 ___ 的人。', big: '吃水不忘（  ）', emoji: '⛲', ans: '挖井人', opts: ['挖井人', '种花人', '放羊人', '画画人'], hint: '懂得感恩帮助我们的人', speak: '吃水不忘什么人' },
    { unit: 'cn_1b_u2', tag: '反义词', prompt: '「早」的反义词是谁？', big: '早 ↔ ?', emoji: '🌅', ans: '晚', opts: ['晚', '明', '快', '去'], hint: '早上喝早茶，晚上看珠江', speak: '早的反义词是什么' },
    { unit: 'cn_1b_u2', tag: '量词', prompt: '一 ___ 水井在村口。', big: '一（  ）水井', emoji: '💧', ans: '口', opts: ['口', '只', '本', '朵'], hint: '井用“口”，一口井', speak: '一什么水井' },
    { unit: 'cn_1b_u2', tag: '《我多想去看看》', prompt: '遥远的北京城，有一座雄伟的 ___。', big: '雄伟的（  ）', emoji: '🏯', ans: '天安门', opts: ['天安门', '小木屋', '小凉亭', '蘑菇房'], hint: '天安门广场升旗仪式非常壮观', speak: '北京城有一座雄伟的什么' },
    { unit: 'cn_1b_u2', tag: '量词', prompt: '一 ___ 弯弯的小路。', big: '一（  ）小路', emoji: '🛣️', ans: '条', opts: ['条', '头', '颗', '把'], hint: '长长的小路用“条”', speak: '一什么小路' },
    { unit: 'cn_1b_u2', tag: '拼音', prompt: '「春」的正确拼音是？', big: '春', emoji: '🌸', ans: 'chūn', opts: ['chūn', 'cūn', 'chún', 'chōng'], hint: '翘舌音 ch，第一声', speak: '春' },

    // cn_1b_u3 下册 阅读三
    { unit: 'cn_1b_u3', tag: '《小公鸡和小鸭子》', prompt: '谁会捉虫子？谁会游泳？', big: '小鸭子会（  ）', emoji: '🦆', ans: '游泳', opts: ['游泳', '爬树', '飞翔', '织网'], hint: '鸭子脚趾间有蹼，最会游泳', speak: '小鸭子会做什么' },
    { unit: 'cn_1b_u3', tag: '《树和喜鹊》', prompt: '后来这里种了好多树，树和喜鹊都很 ___。', big: '很（  ）', emoji: '🌳', ans: '快乐', opts: ['快乐', '孤单', '生气', '害怕'], hint: '有了邻居和朋友就不孤单啦', speak: '有好多邻居以后树和喜鹊怎样' },
    { unit: 'cn_1b_u3', tag: '反义词', prompt: '「孤单」的反义词是谁？', big: '孤单 ↔ ?', emoji: '🤝', ans: '热闹', opts: ['热闹', '安静', '小小', '慢慢'], hint: '很多朋友在一起就很热闹', speak: '孤单的反义词' },
    { unit: 'cn_1b_u3', tag: '《怎么都快乐》', prompt: '一个人可以玩跳绳、折船；两个人可以打 ___。', big: '两个人打（  ）', emoji: '🏸', ans: '羽毛球', opts: ['羽毛球', '拔河', '接力', '足球赛'], hint: '打羽毛球刚好两个人对打', speak: '两个人适合玩什么' },
    { unit: 'cn_1b_u3', tag: '量词', prompt: '选对量词：一 ___ 喜鹊。', big: '一（  ）喜鹊', emoji: '🐦', ans: '只', opts: ['只', '头', '颗', '双'], hint: '小鸟喜鹊用“只”', speak: '一什么喜鹊' },
    { unit: 'cn_1b_u3', tag: '反义词', prompt: '「开」的反义词是谁？', big: '开 ↔ ?', emoji: '🚪', ans: '关', opts: ['关', '出', '黑', '晚'], hint: '开门和关门', speak: '开的反义词是什么' },

    // cn_1b_u4 下册 阅读四
    { unit: 'cn_1b_u4', tag: '《静夜思》', prompt: '床前明月 ___，疑是地上霜。', big: '床前明月（  ）', emoji: '🌙', ans: '光', opts: ['光', '花', '风', '雨'], hint: '李白的《静夜思》', speak: '床前明月什么' },
    { unit: 'cn_1b_u4', tag: '《静夜思》', prompt: '举头望明月，低头思 ___ 乡。', big: '低头思（  ）乡', emoji: '🌕', ans: '故', opts: ['故', '古', '家', '老'], hint: '故乡就是家乡', speak: '举头望明月，低头思什么乡' },
    { unit: 'cn_1b_u4', tag: '《夜色》', prompt: '从前我胆子很小，后来和爸爸去散步，发现夜晚也有 ___。', big: '花草都像白天一样（  ）', emoji: '🌌', ans: '微笑', opts: ['微笑', '哭泣', '打架', '睡觉'], hint: '勇敢看看夜晚，其实很美', speak: '晚上散步花草像什么' },
    { unit: 'cn_1b_u4', tag: '《端午粽》', prompt: '外婆包的粽子是用青青的 ___ 包的。', big: '青青的（  ）', emoji: '🫔', ans: '箬竹叶', opts: ['箬竹叶', '大荷花', '小苹果', '小红枣'], hint: '竹叶清香包糯米和红枣', speak: '粽子是用什么叶子包的' },
    { unit: 'cn_1b_u4', tag: '反义词', prompt: '「黑」的反义词是谁？', big: '黑 ↔ ?', emoji: '🐼', ans: '白', opts: ['白', '亮', '红', '新'], hint: '夜晚黑，白云白', speak: '黑的反义词是什么' },
    { unit: 'cn_1b_u4', tag: '反义词', prompt: '「远」的反义词是谁？', big: '远 ↔ ?', emoji: '🔭', ans: '近', opts: ['近', '高', '低', '慢'], hint: '月亮很远，床头很近', speak: '远的反义词是什么' },

    // cn_1b_u5 下册 识字五
    { unit: 'cn_1b_u5', tag: '《动物儿歌》', prompt: '蜻蜓半空展翅飞，___ 花间捉迷藏。', big: '（  ）花间捉迷藏', emoji: '🦋', ans: '蝴蝶', opts: ['蝴蝶', '蚯蚓', '蚂蚁', '蜘蛛'], hint: '爱在花丛中飞的是蝴蝶', speak: '谁在花间捉迷藏' },
    { unit: 'cn_1b_u5', tag: '《动物儿歌》', prompt: '「蜻、蝶、蚂、蚁、蜘、蛛」都有什么偏旁？', big: '虫字旁！', emoji: '🐜', ans: '虫', opts: ['虫', '木', '氵', '口'], hint: '带虫字旁的字大多跟小虫子有关', speak: '这些字都有什么偏旁' },
    { unit: 'cn_1b_u5', tag: '《古对今》', prompt: '古对今，圆对 ___。', big: '圆对（  ）', emoji: '⬜', ans: '方', opts: ['方', '大', '小', '多'], hint: '圆和方相对', speak: '古对今，圆对什么' },
    { unit: 'cn_1b_u5', tag: '《古对今》', prompt: '严寒对 ___，春暖对秋凉。', big: '严寒对（  ）', emoji: '☀️', ans: '酷暑', opts: ['酷暑', '秋风', '白云', '细雨'], hint: '冬天严寒，夏天酷暑', speak: '严寒对什么' },
    { unit: 'cn_1b_u5', tag: '《操场上》', prompt: '哪个活动要用「脚」踢？', big: '操场上运动 ⚽', emoji: '⚽', ans: '踢足球', opts: ['踢足球', '拍皮球', '打排球', '丢沙包'], hint: '足字旁多跟脚有关', speak: '哪个活动要用脚踢' },
    { unit: 'cn_1b_u5', tag: '《人之初》', prompt: '人之初，性本 ___。', big: '人之初，性本（  ）', emoji: '📜', ans: '善', opts: ['善', '美', '高', '快'], hint: '《三字经》开篇第一句', speak: '人之初，性本什么' },

    // cn_1b_u6 下册 阅读六
    { unit: 'cn_1b_u6', tag: '《池上》', prompt: '小娃撑小艇，偷采白 ___ 回。', big: '偷采白（  ）回', emoji: '🪷', ans: '莲', opts: ['莲', '花', '鱼', '果'], hint: '白居易的《池上》，小娃采白莲', speak: '小娃撑小艇，偷采白什么回' },
    { unit: 'cn_1b_u6', tag: '《小池》', prompt: '小荷才露尖尖角，早有 ___ 立上头。', big: '早有（  ）立上头', emoji: '🪷', ans: '蜻蜓', opts: ['蜻蜓', '蝴蝶', '青蛙', '小鸟'], hint: '杨万里《小池》，小蜻蜓停在荷花上', speak: '小荷才露尖尖角，早有什么立上头' },
    { unit: 'cn_1b_u6', tag: '《荷叶圆圆》', prompt: '小青蛙说：“荷叶是我的 ___！”', big: '荷叶是我的（  ）', emoji: '🐸', ans: '歌台', opts: ['歌台', '摇篮', '停机坪', '凉伞'], hint: '小青蛙蹲在荷叶上呱呱唱歌', speak: '小青蛙说荷叶是我的什么' },
    { unit: 'cn_1b_u6', tag: '《要下雨了》', prompt: '要下雨了，燕子会飞得 ___。', big: '燕子飞得很（  ）', emoji: '🐦', ans: '低', opts: ['低', '高', '远', '慢'], hint: '空气潮湿虫子飞得低，燕子低飞捉虫', speak: '要下雨了燕子飞得高还是低' },
    { unit: 'cn_1b_u6', tag: '《浪花》', prompt: '浪花悄悄地走来，挠挠我的小脚丫，笑得我眼泪都 ___。', big: '海边踩（  ）', emoji: '🌊', ans: '浪花', opts: ['浪花', '白云', '泥土', '落叶'], hint: '课本新编课文《浪花》', speak: '悄悄挠小脚丫的是什么' },
    { unit: 'cn_1b_u6', tag: '反义词', prompt: '「高」的反义词是谁？', big: '高 ↔ ?', emoji: '🗼', ans: '矮', opts: ['矮', '小', '短', '少'], hint: '广州塔很高，小草很矮', speak: '高的反义词是什么' },

    // cn_1b_u7 下册 阅读七
    { unit: 'cn_1b_u7', tag: '《文具的家》', prompt: '贝贝把铅笔、橡皮都放进它们的家——___。', big: '文具的家是（  ）', emoji: '✏️', ans: '文具盒', opts: ['文具盒', '饭碗', '冰箱', '衣柜'], hint: '每天收好文具不丢三落四', speak: '文具的家是什么' },
    { unit: 'cn_1b_u7', tag: '《一分钟》', prompt: '元元多睡了 1 分钟，结果迟到了 ___ 分钟。', big: '多睡1分钟 → 迟到？', emoji: '⏰', ans: '20', opts: ['20', '2', '5', '1'], hint: '珍惜每一分钟！', speak: '元元多睡了一分钟，结果迟到了几分钟' },
    { unit: 'cn_1b_u7', tag: '《动物王国开大会》', prompt: '发通知要说清楚时间、地点、___ 等。', big: '通知要写清（  ）', emoji: '📣', ans: '几点钟', opts: ['几点钟', '天气', '颜色', '身高'], hint: '只有说清楚具体时间大家才能准时到', speak: '通知里要说清楚什么' },
    { unit: 'cn_1b_u7', tag: '《小猴子下山》', prompt: '小猴子最后空着手回家，因为 ___。', big: '见一个爱一个 🐒', emoji: '🌽', ans: '老是扔旧找新', opts: ['老是扔旧找新', '天黑下雨了', '篮子太小', '睡着了'], hint: '做事要专一，有始有终', speak: '小猴子为什么最后空着手回家' },
    { unit: 'cn_1b_u7', tag: '量词', prompt: '选对量词：一 ___ 铅笔。', big: '一（  ）铅笔', emoji: '✏️', ans: '支', opts: ['支', '本', '把', '双'], hint: '细细的笔用“支”', speak: '一什么铅笔' },
    { unit: 'cn_1b_u7', tag: '反义词', prompt: '「快」的反义词是谁？', big: '快 ↔ ?', emoji: '🐢', ans: '慢', opts: ['慢', '轻', '短', '少'], hint: '小兔快，乌龟慢', speak: '快的反义词是什么' },

    // cn_1b_u8 下册 阅读八
    { unit: 'cn_1b_u8', tag: '《棉花姑娘》', prompt: '谁帮棉花姑娘治好了叶子上的蚜虫？', big: '捉蚜虫小医生 🐞', emoji: '🐞', ans: '七星瓢虫', opts: ['七星瓢虫', '燕子', '啄木鸟', '青蛙'], hint: '身上有七个小黑点的益虫', speak: '谁帮棉花姑娘治好了蚜虫' },
    { unit: 'cn_1b_u8', tag: '《咕咚》', prompt: '湖里传来“咕咚”一声，原来只是 ___ 掉进水里了。', big: '“咕咚”其实是？', emoji: '🥭', ans: '木瓜', opts: ['木瓜', '大老虎', '大象', '狮子'], hint: '遇到事情要亲自看一看，不乱跟着跑', speak: '咕咚声原来是什么掉水里了' },
    { unit: 'cn_1b_u8', tag: '《小壁虎借尾巴》', prompt: '小壁虎没借到尾巴，回家一看自己 ___。', big: '小壁虎的尾巴？', emoji: '🦎', ans: '长出新尾巴了', opts: ['长出新尾巴了', '变长了', '会飞了', '不见了'], hint: '壁虎断尾后可以再生哦', speak: '小壁虎后来怎么有尾巴的' },
    { unit: 'cn_1b_u8', tag: '《棉花姑娘》', prompt: '啄木鸟专门捉 ___ 里的害虫。', big: '啄木鸟医生 🌳', emoji: '🌳', ans: '树干', opts: ['树干', '空中', '田里', '水中'], hint: '森林医生啄木鸟', speak: '啄木鸟捉哪里的害虫' },
    { unit: 'cn_1b_u8', tag: '量词', prompt: '选对量词：一 ___ 叶子。', big: '一（  ）叶子', emoji: '🍃', ans: '片', opts: ['片', '颗', '头', '双'], hint: '扁扁薄薄的叶子用“片”', speak: '一什么叶子' },
    { unit: 'cn_1b_u8', tag: '量词', prompt: '选对量词：一 ___ 虾饺（广州早茶）。', big: '一（  ）虾饺', emoji: '🥟', ans: '笼', opts: ['笼', '双', '把', '本'], hint: '早茶点心装在竹蒸笼里叫一笼', speak: '一什么虾饺' },
  ];

  // ==================== 数学固定图形/方位/购物题 ====================
  const MATH_POSITIONS = [
    { unit: 'math_1a_u0', scene: '上', prompt: '小鸟飞在木棉树的哪一边？', ans: '上面', opts: ['上面', '下面', '左边', '里面'], hint: '抬头看高高飞着的小鸟，在“上面”', speak: '小鸟在木棉树的哪一边' },
    { unit: 'math_1a_u0', scene: '下', prompt: '小猫睡在书桌的哪一边？', ans: '下面', opts: ['下面', '上面', '前面', '右边'], hint: '在桌子底下的就是“下面”', speak: '小猫在书桌的哪一边' },
    { unit: 'math_1a_u0', scene: '左', prompt: '茶壶摆在蒸笼的哪一边？', ans: '左边', opts: ['左边', '右边', '上面', '下面'], hint: '伸出拿勺子的那只手认左右哦！', speak: '茶壶在蒸笼的哪一边' },
    { unit: 'math_1a_u0', scene: '右', prompt: '蛋挞摆在蒸笼的哪一边？', ans: '右边', opts: ['右边', '左边', '上面', '下面'], hint: '写字常用的右手边是“右边”', speak: '蛋挞在蒸笼的哪一边' },
  ];

  const MATH_SHAPES_3D = [
    { id: 'cube', name: '正方体', hint: '6 个面都是方方正正的正方形，像骰子' },
    { id: 'cuboid', name: '长方体', hint: '长长方方的，像牛奶盒和文具盒' },
    { id: 'cylinder', name: '圆柱', hint: '上下两个圆圆平平的面，像水杯和易拉罐' },
    { id: 'sphere', name: '球', hint: '圆滚滚的往哪边都能滚，像皮球和西瓜' },
  ];

  const MATH_SHAPES_2D = [
    { id: 'rect', name: '长方形', hint: '四条直边，对边一样长，像课本封面' },
    { id: 'square', name: '正方形', hint: '四条直边全都一样长，方方正正' },
    { id: 'triangle', name: '三角形', hint: '有三条直边和三个尖尖的角' },
    { id: 'circle', name: '圆', hint: '弯弯光滑的一圈，没有尖角' },
    { id: 'para', name: '平行四边形', hint: '四条边斜斜的，对边平行一样长' },
  ];

  const MATH_SHOP_ITEMS = [
    { name: '虾饺', emoji: '🥟', price: 6 },
    { name: '蛋挞', emoji: '🥧', price: 4 },
    { name: '烧卖', emoji: '🥠', price: 5 },
    { name: '奶黄包', emoji: '🥯', price: 3 },
    { name: '双皮奶', emoji: '🍮', price: 8 },
    { name: '肠粉', emoji: '🌯', price: 7 },
    { name: '红豆糕', emoji: '🍰', price: 2 },
    { name: '柠檬茶', emoji: '🧋', price: 9 },
  ];

  // ==================== 英语题库（严格对齐广州出版社《英语口语》Unit） ====================
  const EN_UNIT_DATA = {
    en_1a_u1: {
      words: [
        { en: 'hello', zh: '你好', emoji: '👋' },
        { en: 'hi', zh: '嗨', emoji: '😊' },
        { en: 'goodbye', zh: '再见', emoji: '🙋' },
        { en: 'teacher', zh: '老师', emoji: '🧑‍🏫' },
        { en: 'name', zh: '名字', emoji: '🪪' },
      ],
      phrases: [
        { sit: '早上走进校门见到老师，应该说？', en: 'Good morning!', ans: 'Good morning!', opts: ['Good morning!', 'Good night!', 'Goodbye!', 'Thank you!'], emoji: '🌅', hint: '早上问好用 Good morning!' },
        { sit: '你想告诉新朋友“我叫安迪”，可以说？', en: "Hello, I'm Andy.", ans: "Hello, I'm Andy.", opts: ["Hello, I'm Andy.", 'Good night!', 'I like green.', 'I can jump.'], emoji: '👋', hint: '自我介绍：Hello, I am...' },
        { sit: '放学回家跟同学挥手告别，应该说？', en: 'Goodbye!', ans: 'Goodbye!', opts: ['Goodbye!', 'Good morning!', 'Hello!', 'Sorry!'], emoji: '🎒', hint: '告别说 Goodbye / Bye-bye' },
      ],
    },
    en_1a_u2: {
      words: [
        { en: 'bag', zh: '书包', emoji: '🎒' },
        { en: 'book', zh: '书本', emoji: '📘' },
        { en: 'pen', zh: '钢笔', emoji: '🖊️' },
        { en: 'pencil', zh: '铅笔', emoji: '✏️' },
        { en: 'ruler', zh: '尺子', emoji: '📏' },
        { en: 'eraser', zh: '橡皮', emoji: '🧽' },
      ],
      phrases: [
        { sit: '同学借给你一块橡皮，你要礼貌地说？', en: 'Thank you!', ans: 'Thank you!', opts: ['Thank you!', 'Goodbye!', 'Hello!', "I'm sorry."], emoji: '🙏', hint: '表达感谢说 Thank you!' },
        { sit: '你想说“我有一个新书包”，怎么表达？', en: 'I have a new bag.', ans: 'I have a new bag.', opts: ['I have a new bag.', 'I want a pet.', 'I can run.', 'It is green.'], emoji: '🎒', hint: '“我有……”用 I have...' },
      ],
    },
    en_1a_u3: {
      words: [
        { en: 'one', zh: '1 (一)', emoji: '1️⃣' },
        { en: 'two', zh: '2 (二)', emoji: '2️⃣' },
        { en: 'three', zh: '3 (三)', emoji: '3️⃣' },
        { en: 'four', zh: '4 (四)', emoji: '4️⃣' },
        { en: 'five', zh: '5 (五)', emoji: '5️⃣' },
        { en: 'six', zh: '6 (六)', emoji: '6️⃣' },
        { en: 'seven', zh: '7 (七)', emoji: '7️⃣' },
        { en: 'eight', zh: '8 (八)', emoji: '8️⃣' },
        { en: 'nine', zh: '9 (九)', emoji: '9️⃣' },
        { en: 'ten', zh: '10 (十)', emoji: '🔟' },
      ],
      phrases: [],
    },
    en_1a_u4: {
      words: [
        { en: 'red', zh: '红色', emoji: '🍎', color: '#E84A5F' },
        { en: 'blue', zh: '蓝色', emoji: '🐳', color: '#2F80ED' },
        { en: 'yellow', zh: '黄色', emoji: '🍌', color: '#F2C94C' },
        { en: 'green', zh: '绿色', emoji: '🐸', color: '#27AE60' },
        { en: 'orange', zh: '橙色', emoji: '🍊', color: '#F2994A' },
        { en: 'pink', zh: '粉色', emoji: '🌸', color: '#EC6FA9' },
        { en: 'purple', zh: '紫色', emoji: '🍇', color: '#8E63D2' },
        { en: 'black', zh: '黑色', emoji: '🐼', color: '#333642' },
        { en: 'white', zh: '白色', emoji: '☁️', color: '#DDE5EE' },
      ],
      phrases: [
        { sit: '表达“我喜欢绿色”用哪一句？', en: 'I like green.', ans: 'I like green.', opts: ['I like green.', 'I can jump.', 'I have a bag.', 'Good night!'], emoji: '💚', hint: '“我喜欢……”用 I like...' },
      ],
    },
    en_1a_u5: {
      words: [
        { en: 'scooter', zh: '滑板车', emoji: '🛴' },
        { en: 'ball', zh: '球', emoji: '⚽' },
        { en: 'car', zh: '小汽车', emoji: '🚗' },
        { en: 'doll', zh: '洋娃娃', emoji: '🪆' },
        { en: 'kite', zh: '风筝', emoji: '🪁' },
        { en: 'bike', zh: '自行车', emoji: '🚲' },
      ],
      phrases: [
        { sit: '给朋友展示“这是我的滑板车”怎么说？', en: "Here's my scooter.", ans: "Here's my scooter.", opts: ["Here's my scooter.", 'I want a pet.', 'Good morning!', 'Count to ten.'], emoji: '🛴', hint: '“这是我的……”用 Here is my...' },
      ],
    },
    en_1a_u6: {
      words: [
        { en: 'jump', zh: '跳', emoji: '🤸' },
        { en: 'run', zh: '跑', emoji: '🏃' },
        { en: 'swim', zh: '游泳', emoji: '🏊' },
        { en: 'fly', zh: '飞', emoji: '🕊️' },
        { en: 'sing', zh: '唱歌', emoji: '🎤' },
        { en: 'dance', zh: '跳舞', emoji: '💃' },
      ],
      phrases: [
        { sit: '自豪地说“我会跳！”，用哪句？', en: 'I can jump!', ans: 'I can jump!', opts: ['I can jump!', 'I like red.', 'Goodbye!', 'Thank you!'], emoji: '🦘', hint: '“我会……”用 I can...' },
      ],
    },
    en_1b_u3: {
      words: [
        { en: 'room', zh: '房间', emoji: '🏠' },
        { en: 'bed', zh: '床', emoji: '🛏️' },
        { en: 'desk', zh: '书桌', emoji: '🪑' },
        { en: 'chair', zh: '椅子', emoji: '💺' },
        { en: 'door', zh: '门', emoji: '🚪' },
        { en: 'floor', zh: '地板', emoji: '🪵' },
      ],
      prepositions: [
        { prep: 'in', zh: '在……里面', prompt: 'Look! The cat is ___ the box.', scene: 'in', hint: 'in 表示在箱子里面' },
        { prep: 'on', zh: '在……上面', prompt: 'Look! The book is ___ the desk.', scene: 'on', hint: 'on 表示紧挨着放在上面' },
        { prep: 'under', zh: '在……下面', prompt: 'Look! The ball is ___ the desk.', scene: 'under', hint: 'under 表示在桌子下面' },
        { prep: 'behind', zh: '在……后面', prompt: 'Look! The bag is ___ the chair.', scene: 'behind', hint: 'behind 表示躲在后面' },
      ],
      phrases: [],
    },
    en_1b_u4: {
      words: [
        { en: 'frog', zh: '青蛙', emoji: '🐸' },
        { en: 'duck', zh: '鸭子', emoji: '🦆' },
        { en: 'turtle', zh: '乌龟', emoji: '🐢' },
        { en: 'mouse', zh: '小老鼠', emoji: '🐭' },
        { en: 'spider', zh: '蜘蛛', emoji: '🕷️' },
        { en: 'big', zh: '大的', emoji: '🐘' },
        { en: 'small', zh: '小的', emoji: '🐜' },
        { en: 'fast', zh: '快的', emoji: '🐇' },
        { en: 'slow', zh: '慢的', emoji: '🐌' },
      ],
      phrases: [
        { sit: '“我看到一只大猫”，用哪句？', en: 'I see a big cat.', ans: 'I see a big cat.', opts: ['I see a big cat.', 'I want milk.', 'Goodbye!', 'Put it on the bed.'], emoji: '🐱', hint: '“我看到……”用 I see...' },
      ],
    },
    en_1b_u5: {
      words: [
        { en: 'pet', zh: '宠物', emoji: '🐾' },
        { en: 'cat', zh: '小猫', emoji: '🐱' },
        { en: 'dog', zh: '小狗', emoji: '🐶' },
        { en: 'bird', zh: '小鸟', emoji: '🐦' },
        { en: 'fish', zh: '小鱼', emoji: '🐟' },
        { en: 'rabbit', zh: '兔子', emoji: '🐰' },
      ],
      phrases: [
        { sit: '对妈妈说“我想要一只宠物”，用哪句？', en: 'I want a pet.', ans: 'I want a pet.', opts: ['I want a pet.', 'I can fly.', 'Good night!', "Here's my pen."], emoji: '🐶', hint: '“我想要……”用 I want...' },
      ],
    },
    en_1b_u6: {
      words: [
        { en: 'ice-cream', zh: '冰淇淋', emoji: '🍦' },
        { en: 'milk', zh: '牛奶', emoji: '🥛' },
        { en: 'noodles', zh: '面条', emoji: '🍜' },
        { en: 'hamburger', zh: '汉堡', emoji: '🍔' },
        { en: 'apple', zh: '苹果', emoji: '🍎' },
        { en: 'banana', zh: '香蕉', emoji: '🍌' },
        { en: 'cake', zh: '蛋糕', emoji: '🎂' },
        { en: 'juice', zh: '果汁', emoji: '🧃' },
      ],
      phrases: [
        { sit: '去点心店想说“我想要一个冰淇淋！”，用哪句？', en: 'I want an ice-cream!', ans: 'I want an ice-cream!', opts: ['I want an ice-cream!', 'I see a turtle.', 'Under the desk.', 'Goodbye!'], emoji: '🍦', hint: 'ice-cream 元音开头，前面用 an' },
      ],
    },
  };

  const DIMSUM_REWARDS = [
    { name: '晶莹虾饺', emoji: '🥟' },
    { name: '蟹籽烧卖', emoji: '🥠' },
    { name: '黄金蛋挞', emoji: '🥧' },
    { name: '流沙奶黄包', emoji: '🥯' },
    { name: '香滑肠粉', emoji: '🌯' },
    { name: '叉烧小包', emoji: '🍞' },
    { name: '木棉甜糕', emoji: '🍰' },
    { name: '双皮奶', emoji: '🍮' },
  ];

  const PRAISE_WORDS = [
    '太厉害啦！',
    '满分操作！',
    '哇，真系叻！',
    '小状元就是你！',
    '漂亮！稳稳拿捏！',
    'Awesome!',
    'Super star!',
  ];

  const COMBO_PRAISE_WORDS = [
    '连击超神！',
    '势不可挡！',
    '太强啦，连连答对！',
    'Unstoppable!',
  ];

  const ENCOURAGE_WORDS = [
    '差一点点哦，加油！',
    '没关系，我们记住它！',
    '再试一次肯定行！',
    'Nice try! You got this!',
  ];

  const DATA = {
    BALANCE,
    GRADES,
    SEMESTERS,
    SUBJECTS,
    CARD_SERIES,
    CARDS,
    UNITS,
    CN_BANK,
    MATH_POSITIONS,
    MATH_SHAPES_3D,
    MATH_SHAPES_2D,
    MATH_SHOP_ITEMS,
    EN_UNIT_DATA,
    DIMSUM_REWARDS,
    PRAISE_WORDS,
    COMBO_PRAISE_WORDS,
    ENCOURAGE_WORDS,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DATA;
  } else {
    root.GZ_GRADE1_DATA = DATA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
