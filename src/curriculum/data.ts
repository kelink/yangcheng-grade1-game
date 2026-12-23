/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * 《羊城超能特训营 · 知识大乱斗》v7 广州新教材全单元强化题库与三阶教学配置
 * 100% 完整迁移自 v6.0.0（41 个单元 + 拼音/拼读/田字格/7大数学动画/英语12单元）。
 * 注：英语下册 Unit 1–6 目录已于 2026-12-23 联网核实，来源见 design/curriculum-v2.md。
 */
const BALANCE = {
  version: 7,
  defaultPracticeLength: 12,
  defaultBattleTheme: 'delta',
  practiceLengths: [
    { id: 8, label: '8题 速练', desc: '热身开局', bonusCoins: 0 },
    { id: 12, label: '12题 强化', desc: '默认推荐', bonusCoins: 15 },
    { id: 16, label: '16题 排位', desc: '冲刺封神', bonusCoins: 35 },
  ],
  difficulties: {
    easy: { label: '热身', desc: '每次 8 题 · 极速上手', roundLength: 8, unitLength: 8, starsPerCorrect: 1, comboBonusAt: 3 },
    normal: { label: '强化', desc: '每次 12 题 · 稳步上分', roundLength: 12, unitLength: 12, starsPerCorrect: 1, comboBonusAt: 3 },
    challenge: { label: '排位', desc: '每次 16 题 · 双倍星星', roundLength: 16, unitLength: 16, starsPerCorrect: 2, comboBonusAt: 3 },
  },
  rankTiers: [
    { min: 100, tier: 'SSS', label: '教科书级封神！', color: '#FDE68A' },
    { min: 90, tier: 'SS', label: '全场焦点', color: '#F59E0B' },
    { min: 80, tier: 'S', label: '稳稳拿捏', color: '#10B981' },
    { min: 60, tier: 'A', label: '渐入佳境', color: '#E2E8F0' },
    { min: 0, tier: 'B', label: '萌新上号', color: '#94A3B8' },
  ],
  retryDelayQuestions: 2,
  maxHistoryEntries: 5,
  economy: {
    startingCoins: 25,
    starCoins: { 0: 10, 1: 20, 2: 35, 3: 60 },
    comboCoinStep: 3,
    comboCoinReward: 10,
    comboCoinCap: 45,
    lengthBonus: { 8: 0, 12: 15, 16: 35 },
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
    { id: 'first_star', icon: '⚡', name: '首胜上号', desc: '完成第 1 题' },
    { id: 'first_run', icon: '🏆', name: '全场MVP', desc: '完成第 1 局特训' },
    { id: 'streak_3', icon: '🔥', name: '三连起飞', desc: '连续答对 3 题' },
    { id: 'streak_5', icon: '💥', name: '五连泰裤辣', desc: '连续答对 5 题' },
    { id: 'streak_8', icon: '👑', name: '八连直接封神', desc: '连续答对 8 题' },
    { id: 'cn_5', icon: '🥟', name: '语文破盾手', desc: '累计答对 5 道语文题' },
    { id: 'cn_15', icon: '📜', name: '诗词大魔王', desc: '累计答对 15 道语文题' },
    { id: 'math_5', icon: '🚂', name: '凑十秒算王', desc: '累计答对 5 道数学题' },
    { id: 'math_15', icon: '🧮', name: 'CPU拉满神算', desc: '累计答对 15 道数学题' },
    { id: 'en_5', icon: '🎧', name: '英语听力星', desc: '累计答对 5 道英语题' },
    { id: 'en_15', icon: '🌍', name: '口语全能王', desc: '累计答对 15 道英语题' },
    { id: 'all_round', icon: '🐐', name: '羊城封神王', desc: '单局正确率 ≥ 85% 且答对 ≥ 6 题' },
  ],
};

// ==================== 四级课程导航元数据 ====================
const GRADES = [
  { id: 1, label: '一年级', sub: '广州新教材 · 41 个单元', icon: '🌱', unlocked: true, accent: '#38bdf8' },
  { id: 2, label: '二年级', sub: '即将上线', icon: '🌿', unlocked: false, accent: '#1e9e75' },
  { id: 3, label: '三年级', sub: '即将上线', icon: '🌻', unlocked: false, accent: '#f5a623' },
  { id: 4, label: '四年级', sub: '即将上线', icon: '🚀', unlocked: false, accent: '#2c7be5' },
  { id: 5, label: '五年级', sub: '即将上线', icon: '🧭', unlocked: false, accent: '#8e63d2' },
  { id: 6, label: '六年级', sub: '即将上线', icon: '🎓', unlocked: false, accent: '#ec6fa9' },
];

const SEMESTERS = [
  { id: '1A', label: '上册（第一学期）', short: '上册', icon: '📘', desc: '秋季新学期 · 打牢原理启程' },
  { id: '1B', label: '下册（第二学期）', short: '下册', icon: '📙', desc: '春季新学期 · 进阶决战冲刺' },
];

const SUBJECTS = [
  {
    id: 'cn',
    name: '语文',
    textbook: '新统编版',
    icon: '🥟',
    tagline: '拼音 · 拼读 · 田字格书写 · 古诗阅读',
    theme: 'cn',
    accent: '#f59e0b',
  },
  {
    id: 'math',
    name: '数学',
    textbook: '新人教版',
    icon: '🚂',
    tagline: '原理动画 · 凑十破十 · 图形 · 购物街',
    theme: 'math',
    accent: '#10b981',
  },
  {
    id: 'en',
    name: '英语',
    textbook: '广州出版社《英语口语》',
    icon: '🎈',
    tagline: '听音 · 对话 · 口语跟读 · 四线三格',
    theme: 'en',
    accent: '#38bdf8',
  },
];

// ==================== 三角洲战术终端主题（统一主线） ====================
const BATTLE_THEMES = [
  {
    id: 'delta',
    short: '三角洲特训营',
    title: '三角洲行动 · 羊城特训营',
    sub: '先锋小队苍鹰 / 疾风 / 云雀 · 雷达锁定撤离行动',
    icon: 'crosshair',
    heroName: '苍鹰队长',
    bossName: '铁隼靶机',
    accent: '#10B981',
    accent2: '#F59E0B',
    glow: 'rgba(16, 185, 129, 0.28)',
    hype: ['破甲暴击！', '空投已锁定！', '信号弹拉满，准备撤离！'],
  },
];

// ==================== 战术档案卡册系列（4 系列 × 8 张 = 32 张原创全息闪卡，保留原 ID 兼容存档） ====================
const CARD_SERIES = [
  {
    id: 'egg',
    name: '先锋突击档案',
    short: '先锋突击',
    icon: '⚡',
    desc: '突击尖兵机动涂装与高能推进装备，冲破三线战术通道！',
    packColor: 'linear-gradient(145deg, #10B981 0%, #065F46 55%, #F59E0B 100%)',
    accent: '#10B981',
  },
  {
    id: 'hero',
    name: '空投重装装备',
    short: '空投重装',
    icon: '🛡️',
    desc: '先锋队长级复合护甲与能量核心，硬抗难题稳稳撤离！',
    packColor: 'linear-gradient(145deg, #F59E0B 0%, #1E293B 55%, #10B981 100%)',
    accent: '#F59E0B',
  },
  {
    id: 'tactical',
    name: '暗影特种战术',
    short: '暗影战术',
    icon: '🛰️',
    desc: '夜视装备、黄金通行卡与空投秘宝，锁定满星撤离！',
    packColor: 'linear-gradient(145deg, #10b981 0%, #0f172a 55%, #f59e0b 100%)',
    accent: '#10b981',
  },
  {
    id: 'plant',
    name: '防空雷达阵列',
    short: '防空雷达',
    icon: '📡',
    desc: '脉冲拦截炮台与雷达锁定矩阵，守护羊城防线绝不失守！',
    packColor: 'linear-gradient(145deg, #059669 0%, #0B1119 55%, #F59E0B 100%)',
    accent: '#34D399',
  },
];

const CARDS = [
  { id: 'egg_r1', series: 'egg', rarity: 'R', name: '疾风突击靴', title: '机动先锋装备', flavor: '轻量化缓震推进鞋底，三线切道稳如闪电！' },
  { id: 'egg_r2', series: 'egg', rarity: 'R', name: '翡翠信号烟', title: '撤离指引信标', flavor: '亮起翡翠烟雾标注安全路线，答对一题就前进一格。' },
  { id: 'egg_r3', series: 'egg', rarity: 'R', name: '早茶补给包', title: '羊城特训口粮', flavor: '装满热腾腾虾饺与能量饮，珠江晨训满血复活。' },
  { id: 'egg_sr1', series: 'egg', rarity: 'SR', name: '闪电滑索扣', title: '高速突防配件', flavor: '钢索高速滑降稳如磐石，连击三题也不晃！' },
  { id: 'egg_sr2', series: 'egg', rarity: 'SR', name: '夜幕涂装罐', title: '暗影迷彩喷漆', flavor: '哑光碳灰搭配翡翠细线，把整张答卷刷出 SSS 质感。' },
  { id: 'egg_sr3', series: 'egg', rarity: 'SR', name: '高频战术耳麦', title: '云雀同款通信', flavor: '降噪拾音清晰无比，边听题边跟读节奏拉满！' },
  { id: 'egg_ssr1', series: 'egg', rarity: 'SSR', name: '黄金撤离徽', title: '全场MVP', flavor: '刻着三角洲雄鹰徽记，只有连胜封神的先锋才能拥有！' },
  { id: 'egg_ur1', series: 'egg', rarity: 'UR', name: '极光突防核心', title: '传说级推进引擎', flavor: '释放翡翠与琥珀双色尾焰，点亮整条羊城突防航道！' },

  { id: 'hero_r1', series: 'hero', rarity: 'R', name: '钛金护肩甲', title: '初阶防护', flavor: '轻质合金护肩贴合肩线，稳稳护住每一次思考。' },
  { id: 'hero_r2', series: 'hero', rarity: 'R', name: '疾风披风翼', title: '机动斥候', flavor: '翡翠战术飘带迎风扬起，解题速度像风一样轻盈。' },
  { id: 'hero_r3', series: 'hero', rarity: 'R', name: '赤琥护目镜', title: '苍鹰同款目镜', flavor: '琥珀金镀膜抗眩光，题干重点一眼锁定！' },
  { id: 'hero_sr1', series: 'hero', rarity: 'SR', name: '雷霆能量匣', title: '脉冲充能舱', flavor: '深灰外壳嵌着琥珀导光条，每答对一题就充能一格！' },
  { id: 'hero_sr2', series: 'hero', rarity: 'SR', name: '珠江水冷盾', title: '冷静防御盾', flavor: '恒温涂层稳住心态，冷静细心算出每一道凑十题。' },
  { id: 'hero_sr3', series: 'hero', rarity: 'SR', name: '木棉先锋章', title: '羊城荣誉章', flavor: '刻着广州木棉花纹样，把春天勇气带进特训场。' },
  { id: 'hero_ssr1', series: 'hero', rarity: 'SSR', name: '曜金空投箱', title: '空投顶级装备', flavor: '高空降落的钛金补给箱，驱散一切小粗心！' },
  { id: 'hero_ur1', series: 'hero', rarity: 'UR', name: '苍鹰司令战甲', title: '传说级重装套装', flavor: '先锋队长全装形态，见证羊城小战士的每一次突破！' },

  { id: 'tac_r1', series: 'tactical', rarity: 'R', name: '夜视探索镜', title: '细心观察器', flavor: '戴上翡翠护目镜，拼音声调的细微差别一眼看穿！' },
  { id: 'tac_r2', series: 'tactical', rarity: 'R', name: '侦察迷你机', title: '小巧飞行员', flavor: '四旋翼嗡嗡巡航，替你把错题提前扫描出来。' },
  { id: 'tac_r3', series: 'tactical', rarity: 'R', name: '加密对讲机', title: '英语小频段', flavor: '滴滴两声连线好友，用清晰发音互道 Good morning!' },
  { id: 'tac_sr1', series: 'tactical', rarity: 'SR', name: '黄金通行卡', title: '智慧密钥', flavor: '镌刻全息防伪条纹，刷开知识宝库的神秘大门！' },
  { id: 'tac_sr2', series: 'tactical', rarity: 'SR', name: '翡翠补给箱', title: '惊喜能量舱', flavor: '缝隙透出翡翠微光，里面装满鼓励与闯关币。' },
  { id: 'tac_sr3', series: 'tactical', rarity: 'SR', name: '全息罗盘仪', title: '方位领航腕表', flavor: '上下前后左右全掌握，特训寻宝从不迷路。' },
  { id: 'tac_ssr1', series: 'tactical', rarity: 'SSR', name: '先锋荣耀章', title: '满星勋章', flavor: '金翠羽翼托起五芒核心，颁给坚持完成挑战的你！' },
  { id: 'tac_ur1', series: 'tactical', rarity: 'UR', name: '钻石核心匣', title: '传说级机密档案', flavor: '悬浮于装甲光框中的棱晶核心，凝聚全部专注力！' },

  { id: 'plant_r1', series: 'plant', rarity: 'R', name: '脉冲拦截炮', title: '防空主力炮台', flavor: '翡翠激光炮管装填完毕，锁定铁隼靶机一发命中！' },
  { id: 'plant_r2', series: 'plant', rarity: 'R', name: '极寒干扰仪', title: '控场扫描模块', flavor: '低温电磁脉冲精准命中，瞬间减缓来袭目标速度！' },
  { id: 'plant_r3', series: 'plant', rarity: 'R', name: '合金屏障墙', title: '前排硬核护盾', flavor: '钛合金外壳硬接所有难题，稳住阵型给大脑充能反打！' },
  { id: 'plant_sr1', series: 'plant', rarity: 'SR', name: '聚能太阳能板', title: '高能供电阵列', flavor: '黄金受光板持续输出电能，雷达刷新速度直接拉满！' },
  { id: 'plant_sr2', series: 'plant', rarity: 'SR', name: '磁暴雷达盘', title: '破甲干扰专家', flavor: '一发脉冲把干扰信号全部清空，难题瞬间变透明！' },
  { id: 'plant_sr3', series: 'plant', rarity: 'SR', name: '闪电电弧塔', title: '链式脉冲防线', flavor: '电弧在防线坐标间快速跃迁，连击 3+ 直接净空！' },
  { id: 'plant_ssr1', series: 'plant', rarity: 'SSR', name: '轨道重型信标', title: '终极雷达核心', flavor: '锁定高空空投通道，一发脉冲轰出满屏 SSS 光波！' },
  { id: 'plant_ur1', series: 'plant', rarity: 'UR', name: '天眼主控阵列', title: '传说级防空主宰', flavor: '执掌全城雷达网的终极指挥核心，全场 MVP 非它莫属！' },
];

// ==================== 单元地图清单（一年级共 41 个单元） ====================
const UNITS = [
  // 语文 1A（新统编版）
  { id: 'cn_1a_u1', subject: 'cn', semester: '1A', code: '识字一', title: '天地人·日月山川', icon: '⛰️', desc: '天地人、金木水火土、口耳目手足、日月山川、田字格书写' },
  { id: 'cn_1a_u2', subject: 'cn', semester: '1A', code: '拼音一', title: '单韵母与 bpmf dtnl', icon: '🔤', desc: 'a o e i u ü、b p m f、d t n l 声调与两拼碰撞' },
  { id: 'cn_1a_u3', subject: 'cn', semester: '1A', code: '拼音二', title: '声母平翘舌', icon: '🗣️', desc: 'g k h、j q x、z c s、zh ch sh r、y w 拼读实战' },
  { id: 'cn_1a_u4', subject: 'cn', semester: '1A', code: '拼音三', title: '复韵母与前后鼻音', icon: '🎵', desc: 'ai ei ui、ao ou iu、ie üe er、an en、ang eng 声调标法' },
  { id: 'cn_1a_u5', subject: 'cn', semester: '1A', code: '阅读五', title: '秋天·江南·四季', icon: '🪷', desc: '秋天、江南、雪地里的小画家、四季与书写' },
  { id: 'cn_1a_u6', subject: 'cn', semester: '1A', code: '识字六', title: '对韵歌·日月明', icon: '🎒', desc: '对韵歌、日月明会意字、小书包、升国旗' },
  { id: 'cn_1a_u7', subject: 'cn', semester: '1A', code: '阅读七', title: '小小的船·影子', icon: '🌙', desc: '小小的船、影子方位词、两件宝与量词' },
  { id: 'cn_1a_u8', subject: 'cn', semester: '1A', code: '阅读八', title: '比尾巴·乌鸦喝水', icon: '🐦', desc: '比尾巴、乌鸦喝水、雨点儿多音字与拼写' },
  // 语文 1B（新统编版）
  { id: 'cn_1b_u1', subject: 'cn', semester: '1B', code: '识字一', title: '小青蛙·猜字谜', icon: '🐸', desc: '春夏秋冬、姓氏歌、青字族偏旁辨析、猜字谜' },
  { id: 'cn_1b_u2', subject: 'cn', semester: '1B', code: '阅读二', title: '吃水不忘挖井人', icon: '💧', desc: '吃水不忘挖井人、我多想去看看、拼写练习' },
  { id: 'cn_1b_u3', subject: 'cn', semester: '1B', code: '阅读三', title: '小公鸡和小鸭子', icon: '🦆', desc: '小公鸡和小鸭子、树和喜鹊、怎么都快乐' },
  { id: 'cn_1b_u4', subject: 'cn', semester: '1B', code: '阅读四', title: '静夜思·端午粽', icon: '🌕', desc: '静夜思、夜色、端午粽与反义词' },
  { id: 'cn_1b_u5', subject: 'cn', semester: '1B', code: '识字五', title: '古对今·人之初', icon: '📜', desc: '动物儿歌虫字旁、古对今、操场上、人之初' },
  { id: 'cn_1b_u6', subject: 'cn', semester: '1B', code: '阅读六', title: '池上·小池·荷叶', icon: '🌿', desc: '池上、小池、浪花、荷叶圆圆、要下雨了' },
  { id: 'cn_1b_u7', subject: 'cn', semester: '1B', code: '阅读七', title: '文具的家·一分钟', icon: '✏️', desc: '文具的家、一分钟、动物王国开大会、小猴子下山' },
  { id: 'cn_1b_u8', subject: 'cn', semester: '1B', code: '阅读八', title: '棉花姑娘·咕咚', icon: '🦎', desc: '棉花姑娘、咕咚、小壁虎借尾巴与量词' },

  // 数学 1A（新人教版）
  { id: 'math_1a_u0', subject: 'math', semester: '1A', code: '数学游戏', title: '教室找一找（方位）', icon: '🧭', desc: '上下、前后、左右、里外，建立空间雷达感' },
  { id: 'math_1a_u1', subject: 'math', semester: '1A', code: '第一单元', title: '5 以内分与合和加减', icon: '🍓', desc: '数一数、比大小、分与合滑块动画与加减法' },
  { id: 'math_1a_u2', subject: 'math', semester: '1A', code: '第二单元', title: '6~10 认识和加减', icon: '🥟', desc: '十格能量盘、青蛙跳数轴、6~10 凑合与加减' },
  { id: 'math_1a_u3', subject: 'math', semester: '1A', code: '第三单元', title: '认识立体图形', icon: '📦', desc: '长方体、正方体、圆柱、球滚动特征演示' },
  { id: 'math_1a_u4', subject: 'math', semester: '1A', code: '第四单元', title: '11~20 的认识', icon: '🥢', desc: '计数器十位与个位、比较大小与 10+n' },
  { id: 'math_1a_u5', subject: 'math', semester: '1A', code: '第五单元', title: '20 以内进位加法', icon: '🚂', desc: '黄金凑十能量笼 + 青蛙跳数轴双动画教学' },
  // 数学 1B（新人教版）
  { id: 'math_1b_u1', subject: 'math', semester: '1B', code: '第一单元', title: '认识平面图形', icon: '🔺', desc: '长方形、正方形、三角形、圆、平行四边形特征' },
  { id: 'math_1b_u2', subject: 'math', semester: '1B', code: '第二单元', title: '20 以内退位减法', icon: '🍰', desc: '破十法爆破动画 + 想加算减' },
  { id: 'math_1b_u3', subject: 'math', semester: '1B', code: '第三单元', title: '100 以内数的认识', icon: '🔢', desc: '几十几组成、相邻数、数位与鳄鱼比大小' },
  { id: 'math_1b_u4', subject: 'math', semester: '1B', code: '第四单元', title: '100 以内口算加减', icon: '⚡', desc: '整十数加减、两位数加减一位数与满十进一' },
  { id: 'math_1b_u5', subject: 'math', semester: '1B', code: '第五单元', title: '100 以内笔算加减', icon: '🧮', desc: '竖式对齐个位十位、进位计算动画解析' },
  { id: 'math_1b_u6', subject: 'math', semester: '1B', code: '欢乐购物街', title: '人民币买早茶', icon: '💴', desc: '收银找零动画 + 买两样合算总额' },
  // 数学 拓展趣味
  { id: 'math_extra_clock', subject: 'math', semester: '1A', code: '拓展趣味', title: '认识钟表（整点/半点）', icon: '⏰', desc: '整点、半点与一小时后的时间推理', isExtra: true },

  // 英语 1A（广州出版社《英语口语》）
  { id: 'en_1a_u1', subject: 'en', semester: '1A', code: 'Unit 1', title: "Hello, I'm Andy", icon: '👋', desc: '打招呼、问好对话、口语跟读与四线三格写字母' },
  { id: 'en_1a_u2', subject: 'en', semester: '1A', code: 'Unit 2', title: 'I Have a New Bag', icon: '🎒', desc: '文具词汇、缺字母拼写、对话与书写' },
  { id: 'en_1a_u3', subject: 'en', semester: '1A', code: 'Unit 3', title: 'Count from One to Ten', icon: '🔟', desc: '数字 1~10 听音辨词、口语计数与拼写' },
  { id: 'en_1a_u4', subject: 'en', semester: '1A', code: 'Unit 4', title: 'I Like Green', icon: '🎨', desc: '颜色单词、听力气球、喜好对话与书写' },
  { id: 'en_1a_u5', subject: 'en', semester: '1A', code: 'Unit 5', title: "Here's My Scooter", icon: '🛴', desc: '玩具词汇、分享对话、口语与四线三格' },
  { id: 'en_1a_u6', subject: 'en', semester: '1A', code: 'Unit 6', title: 'I Can Jump', icon: '🤸', desc: '动作词汇、I can... 句型跟读与拼写' },
  // 英语 1B（广州出版社《英语口语》U1–U6 目录已联网核实，来源见 design/curriculum-v2.md）
  { id: 'en_1b_u1', subject: 'en', semester: '1B', code: 'Unit 1', title: 'I Love My Family', icon: '👨‍👩‍👧‍👦', desc: '家庭成员称谓、tall/short·big/small、Who\'s this? 问答与跟读' },
  { id: 'en_1b_u2', subject: 'en', semester: '1B', code: 'Unit 2', title: 'Come To My House', icon: '🏡', desc: '房间与活动词汇、Come to.../Let\'s... 与 Where is...? 问答' },
  { id: 'en_1b_u3', subject: 'en', semester: '1B', code: 'Unit 3', title: 'This Is My Room', icon: '🛏️', desc: '房间家具 + in/on/under/behind 捉迷藏与跟读' },
  { id: 'en_1b_u4', subject: 'en', semester: '1B', code: 'Unit 4', title: 'What Do You See?', icon: '🐸', desc: '动物观察、形容词特征、口语对话与书写' },
  { id: 'en_1b_u5', subject: 'en', semester: '1B', code: 'Unit 5', title: 'I Want a Pet', icon: '🐱', desc: '宠物单词、愿望句型跟读与缺字母拼写' },
  { id: 'en_1b_u6', subject: 'en', semester: '1B', code: 'Unit 6', title: 'I Want an Ice-cream!', icon: '🍦', desc: '食物点单、礼貌对话、跟读与书写' },
];

// ==================== 语文强化题库（16 单元，每单元 ≥ 10 题） ====================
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
  { unit: 'cn_1a_u1', tag: '象形字', prompt: '像弯弯月牙一样的汉字是？', big: '🌙 象形字', emoji: '🌙', ans: '月', opts: ['月', '日', '田', '禾'], hint: '月字像挂在天上的弯月', speak: '像弯弯月牙的字是什么' },
  { unit: 'cn_1a_u1', tag: '反义词', prompt: '「上」的反义词是谁？', big: '上 ↔ ?', emoji: '⬆️', ans: '下', opts: ['下', '左', '大', '多'], hint: '天在上，地在下', speak: '上的反义词是什么' },

  // cn_1a_u2 拼音一
  { unit: 'cn_1a_u2', tag: '单韵母', prompt: '小 ü 见到大 y，正确拼法是？', big: 'y + ü = ?', emoji: '🐟', ans: 'yu', opts: ['yu', 'yü', 'yi', 'wu'], hint: '小 ü 见到大 y，擦掉眼泪去掉两点', speak: '小鱼的 yu 怎么拼' },
  { unit: 'cn_1a_u2', tag: '声母 bpmf', prompt: '「妈」的正确拼音是？', big: '妈', emoji: '👩', ans: 'mā', opts: ['mā', 'má', 'mǎ', 'mà'], hint: '声母 m，第一声', speak: '妈' },
  { unit: 'cn_1a_u2', tag: '声母 bpmf', prompt: '「爸」的正确拼音是？', big: '爸', emoji: '👨', ans: 'bà', opts: ['bà', 'pà', 'bā', 'bǎ'], hint: '声母 b 不送气，第四声', speak: '爸' },
  { unit: 'cn_1a_u2', tag: '声母 dtnl', prompt: '「马」的正确拼音是？', big: '马', emoji: '🐴', ans: 'mǎ', opts: ['mǎ', 'mā', 'má', 'mà'], hint: '第三声拐弯读', speak: '马' },
  { unit: 'cn_1a_u2', tag: '声母 dtnl', prompt: '「你」的声母是？', big: 'nǐ → 声母？', emoji: '🧒', ans: 'n', opts: ['n', 'l', 'm', 't'], hint: '鼻音 n，捏鼻子气流受阻', speak: '你的声母是什么' },
  { unit: 'cn_1a_u2', tag: '声母 dtnl', prompt: '「路」的声母是？', big: 'lù → 声母？', emoji: '🛣️', ans: 'l', opts: ['l', 'n', 'd', 't'], hint: '边音 l，小路弯弯', speak: '路的声母是什么' },
  { unit: 'cn_1a_u2', tag: '声母 bpmf', prompt: '「佛」和「父」相同的声母是？', big: 'fú / fù', emoji: '✨', ans: 'f', opts: ['f', 'b', 'p', 'm'], hint: '上牙轻咬下唇发 f', speak: 'fú 和 fù 相同的声母' },
  { unit: 'cn_1a_u2', tag: '声母辨析', prompt: '「右下半圆」像哪个声母？', big: 'b 还是 d？', emoji: '🔤', ans: 'b', opts: ['b', 'd', 'p', 'q'], hint: '右下半圆 b b b，左下半圆 d d d', explain: '“右下半圆 b b b”，半圆在右边就是 b；d 是半圆在左边，正好相反。', speak: '右下半圆像哪个声母' },
  { unit: 'cn_1a_u2', tag: '声母辨析', prompt: '「土」的正确拼音是？', big: '土', emoji: '🏜️', ans: 'tǔ', opts: ['tǔ', 'dǔ', 'tū', 'tù'], hint: '送气音 t，第三声', speak: '土' },
  { unit: 'cn_1a_u2', tag: '声调规律', prompt: '标声调时，排在最前面的老大是谁？', big: '标调歌', emoji: '🎵', ans: 'a', opts: ['a', 'e', 'i', 'u'], hint: '有 a 不放过，没 a 找 o e', speak: '标声调最先标哪个韵母' },

  // cn_1a_u3 拼音二
  { unit: 'cn_1a_u3', tag: '声母 jqx', prompt: '小 ü 见到 j q x，正确拼写是？', big: 'j + ü = ?', emoji: '🍊', ans: 'ju', opts: ['ju', 'jü', 'qu', 'xu'], hint: 'j q x 真淘气，见面去掉两点', speak: 'j 和 ü 拼成什么' },
  { unit: 'cn_1a_u3', tag: '平翘舌', prompt: '「竹」是翘舌音，选正确拼音：', big: '竹', emoji: '🎋', ans: 'zhú', opts: ['zhú', 'zú', 'zhǔ', 'zhù'], hint: '舌尖翘起来发 zh，第二声', speak: '竹' },
  { unit: 'cn_1a_u3', tag: '平翘舌', prompt: '「草」的正确拼音是？', big: '草', emoji: '🌱', ans: 'cǎo', opts: ['cǎo', 'chǎo', 'cáo', 'cào'], hint: '平舌音 c，第三声', speak: '草' },
  { unit: 'cn_1a_u3', tag: '平翘舌', prompt: '「手」的正确拼音是？', big: '手', emoji: '✋', ans: 'shǒu', opts: ['shǒu', 'sǒu', 'shóu', 'shòu'], hint: '翘舌音 sh，第三声', speak: '手' },
  { unit: 'cn_1a_u3', tag: '声母 gkh', prompt: '「花」的正确拼音是？', big: '花', emoji: '🌺', ans: 'huā', opts: ['huā', 'fā', 'huá', 'hā'], hint: '三拼音节 h-u-ā，木棉花开', speak: '花' },
  { unit: 'cn_1a_u3', tag: '整体认读', prompt: '「云」的正确拼音是？', big: '云', emoji: '☁️', ans: 'yún', opts: ['yún', 'yǘn', 'yǔn', 'wún'], hint: '整体认读音节 yun，第二声', speak: '云' },
  { unit: 'cn_1a_u3', tag: '整体认读', prompt: '「雨」的正确拼音是？', big: '雨', emoji: '🌧️', ans: 'yǔ', opts: ['yǔ', 'yǚ', 'yú', 'yù'], hint: '整体认读音节 yu，第三声', speak: '雨' },
  { unit: 'cn_1a_u3', tag: '声母 jqx', prompt: '「q + ü → ?」去掉两点是？', big: 'q + ü = ?', emoji: '🎶', ans: 'qu', opts: ['qu', 'qü', 'ju', 'pu'], hint: 'j q x 见 ü 都要去掉两点', speak: 'q 和 ü 拼成什么' },
  { unit: 'cn_1a_u3', tag: '声母 gkh', prompt: '「瓜」是三拼音节，正确的拼音是？', big: '瓜', emoji: '🍉', ans: 'guā', opts: ['guā', 'gā', 'kuā', 'guà'], hint: 'g-u-ā，第一声', speak: '瓜' },
  { unit: 'cn_1a_u3', tag: '平翘舌', prompt: '「四」是平舌音，拼音是？', big: '四', emoji: '4️⃣', ans: 'sì', opts: ['sì', 'shì', 'sí', 'sǐ'], hint: '平舌 s，整体认读 si', explain: '“四”是平舌音，舌尖平平地对着牙齿读 sì；翘舌的 shì 是“是”。', speak: '四' },

  // cn_1a_u4 拼音三
  { unit: 'cn_1a_u4', tag: '复韵母', prompt: '「鸟」的正确拼音是？', big: '鸟', emoji: '🐦', ans: 'niǎo', opts: ['niǎo', 'liǎo', 'nǎo', 'niào'], hint: '声母 n + 介母 i + 韵母 ao', speak: '鸟' },
  { unit: 'cn_1a_u4', tag: '复韵母', prompt: '「秋」的声调标在哪个字母上？', big: 'qiū 还是 quī？', emoji: '🍂', ans: 'qiū', opts: ['qiū', 'quī', 'qiú', 'qū'], hint: 'i 和 u 并列标在后，标在 u 上', speak: '秋' },
  { unit: 'cn_1a_u4', tag: '复韵母', prompt: '「月」的正确拼音是？', big: '月', emoji: '🌙', ans: 'yuè', opts: ['yuè', 'yüè', 'yué', 'yè'], hint: '整体认读音节 yue，第四声', speak: '月' },
  { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「风」的正确拼音是？', big: '风', emoji: '🍃', ans: 'fēng', opts: ['fēng', 'fēn', 'féng', 'hēng'], hint: '后鼻音 eng', speak: '风' },
  { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「羊」的正确拼音是？', big: '羊', emoji: '🐐', ans: 'yáng', opts: ['yáng', 'yán', 'yǎng', 'ráng'], hint: '后鼻音 ang，广州五羊', speak: '羊' },
  { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「虫」的正确拼音是？', big: '虫', emoji: '🐛', ans: 'chóng', opts: ['chóng', 'cóng', 'chón', 'zhóng'], hint: '翘舌 ch + 后鼻音 ong', speak: '虫' },
  { unit: 'cn_1a_u4', tag: '后鼻音', prompt: '「星」的正确拼音是？', big: '星', emoji: '⭐', ans: 'xīng', opts: ['xīng', 'xīn', 'qīng', 'xíng'], hint: '后鼻音 ing', speak: '星' },
  { unit: 'cn_1a_u4', tag: '前鼻音', prompt: '「门」的韵母是前鼻音：', big: '门', emoji: '🚪', ans: 'mén', opts: ['mén', 'méng', 'mēn', 'nén'], hint: '前鼻音 en，第二声', speak: '门' },
  { unit: 'cn_1a_u4', tag: '复韵母', prompt: '「水」的韵母 ui 标声调标在谁头上？', big: 'shuǐ', emoji: '💧', ans: 'i', opts: ['i', 'u', 's', 'h'], hint: 'i u 并列标在后，所以标在 i 上', speak: '水的拼音声调标在哪个字母上' },
  { unit: 'cn_1a_u4', tag: '整体认读', prompt: '「夜」的整体认读音节是？', big: '夜', emoji: '🌃', ans: 'yè', opts: ['yè', 'yiè', 'yé', 'iè'], hint: '整体认读音节 ye，第四声', speak: '夜' },

  // cn_1a_u5 阅读五
  { unit: 'cn_1a_u5', tag: '《秋天》', prompt: '大雁往南飞，一会儿排成个“人”字，一会儿排成个“___”字。', big: '排成个（  ）字', emoji: '🦅', ans: '一', opts: ['一', '十', '大', '小'], hint: '排成“人”字和“一”字', speak: '一会儿排成个人字，一会儿排成个什么字' },
  { unit: 'cn_1a_u5', tag: '《江南》', prompt: '江南可采莲，莲叶何 ___。', big: '莲叶何（  ）', emoji: '🪷', ans: '田田', opts: ['田田', '圆圆', '红红', '大大'], hint: '荷叶一片连一片，非常茂盛', speak: '江南可采莲，莲叶何什么' },
  { unit: 'cn_1a_u5', tag: '《雪地里的小画家》', prompt: '小鸡画 ___，小狗画梅花。', big: '小鸡画（  ）', emoji: '🐥', ans: '竹叶', opts: ['竹叶', '枫叶', '月牙', '花朵'], hint: '小鸡脚印细细三条，像竹叶', speak: '小鸡画什么，小狗画梅花' },
  { unit: 'cn_1a_u5', tag: '《雪地里的小画家》', prompt: '青蛙为什么没参加？它在洞里 ___。', big: '它在洞里（  ）', emoji: '🐸', ans: '睡着啦', opts: ['睡着啦', '唱歌啦', '画画啦', '游泳啦'], hint: '冬天青蛙要冬眠睡觉呢', speak: '青蛙为什么没参加，它在洞里做什么' },
  { unit: 'cn_1a_u5', tag: '《四季》', prompt: '谷穗弯弯，他鞠着躬说：“我是 ___。”', big: '我是（  ）', emoji: '🌾', ans: '秋天', opts: ['秋天', '春天', '夏天', '冬天'], hint: '稻谷成熟弯下腰是秋天', speak: '谷穗弯弯，他说我是哪个季节' },
  { unit: 'cn_1a_u5', tag: '《咏鹅》', prompt: '鹅，鹅，鹅，曲项向天 ___。', big: '曲项向天（  ）', emoji: '🦢', ans: '歌', opts: ['歌', '波', '河', '草'], hint: '白毛浮绿水，红掌拨清波', speak: '鹅鹅鹅，曲项向天什么' },
  { unit: 'cn_1a_u5', tag: '《雪地里的小画家》', prompt: '小鸭画 ___，小马画月牙。', big: '小鸭画（  ）', emoji: '🦆', ans: '枫叶', opts: ['枫叶', '竹叶', '菊花', '雪花'], hint: '鸭掌有蹼像枫叶', speak: '小鸭画什么，小马画月牙' },
  { unit: 'cn_1a_u5', tag: '《秋天》', prompt: '一片片 ___ 从树上落下来。', big: '一片片（  ）', emoji: '🍂', ans: '叶子', opts: ['叶子', '白云', '鱼儿', '星星'], hint: '秋天天气凉了，树叶黄了', speak: '一片片什么从树上落下来' },
  { unit: 'cn_1a_u5', tag: '词语搭配', prompt: '哪一个词语搭配最恰当？', big: '弯弯的（  ）', emoji: '🌾', ans: '谷穗', opts: ['谷穗', '苹果', '太阳', '桌子'], hint: '稻谷沉甸甸地弯着腰', speak: '弯弯的什么' },
  { unit: 'cn_1a_u5', tag: '拼音识字', prompt: '「秋」的正确拼音是？', big: '秋', emoji: '🍁', ans: 'qiū', opts: ['qiū', 'quī', 'qiú', 'xiū'], hint: '秋天第一声 qiū', speak: '秋' },

  // cn_1a_u6 识字六
  { unit: 'cn_1a_u6', tag: '《对韵歌》', prompt: '云对雨，雪对 ___。', big: '雪对（  ）', emoji: '❄️', ans: '风', opts: ['风', '花', '树', '水'], hint: '山清对水秀，柳绿对桃红', speak: '云对雨，雪对什么' },
  { unit: 'cn_1a_u6', tag: '《对韵歌》', prompt: '山清对水秀，柳绿对 ___。', big: '柳绿对（  ）', emoji: '🌸', ans: '桃红', opts: ['桃红', '花香', '白云', '春风'], hint: '颜色对颜色：绿对红', speak: '山清对水秀，柳绿对什么' },
  { unit: 'cn_1a_u6', tag: '《日月明》', prompt: '日月 ___，田力男。', big: '日 + 月 = ?', emoji: '☀️', ans: '明', opts: ['明', '林', '众', '森'], hint: '太阳和月亮加在一起特别明亮', speak: '日加月等于什么字' },
  { unit: 'cn_1a_u6', tag: '《日月明》', prompt: '三人 ___，三木森。', big: '人 + 人 + 人 = ?', emoji: '👨‍👩‍👧', ans: '众', opts: ['众', '从', '双', '明'], hint: '三个人表示人很多', speak: '三个人组成什么字' },
  { unit: 'cn_1a_u6', tag: '《小书包》', prompt: '选对量词：一 ___ 课本。', big: '一（  ）课本', emoji: '📘', ans: '本', opts: ['本', '支', '把', '条'], hint: '书本用量词“本”', speak: '一什么课本' },
  { unit: 'cn_1a_u6', tag: '《升国旗》', prompt: '五星红旗，我们的 ___。', big: '我们的（  ）', emoji: '🚩', ans: '国旗', opts: ['国旗', '书包', '学校', '老师'], hint: '升国旗时要立正敬礼', speak: '五星红旗，我们的什么' },
  { unit: 'cn_1a_u6', tag: '《日月明》', prompt: '小大 ___，小土尘。', big: '小 + 大 = ?', emoji: '🔺', ans: '尖', opts: ['尖', '男', '从', '林'], hint: '上面小下面大就是“尖”', speak: '小加大组成什么字' },
  { unit: 'cn_1a_u6', tag: '《日月明》', prompt: '双木 ___，表示很多树。', big: '木 + 木 = ?', emoji: '🌲', ans: '林', opts: ['林', '森', '明', '休'], hint: '两棵树是林，三棵树是森', speak: '两个木组成什么字' },
  { unit: 'cn_1a_u6', tag: '量词', prompt: '选对量词：一 ___ 尺子。', big: '一（  ）尺子', emoji: '📏', ans: '把', opts: ['把', '本', '朵', '头'], hint: '尺子、雨伞常用“把”', speak: '一什么尺子' },
  { unit: 'cn_1a_u6', tag: '反义词', prompt: '「大」的反义词是谁？', big: '大 ↔ ?', emoji: '🐘', ans: '小', opts: ['小', '少', '短', '矮'], hint: '大象大，蚂蚁小', speak: '大的反义词是什么' },

  // cn_1a_u7 阅读七
  { unit: 'cn_1a_u7', tag: '《小小的船》', prompt: '弯弯的 ___ 小小的船。', big: '弯弯的（  ）', emoji: '🌙', ans: '月儿', opts: ['月儿', '云儿', '星儿', '花儿'], hint: '两头尖尖的弯月亮像小船', speak: '弯弯的什么小小的船' },
  { unit: 'cn_1a_u7', tag: '《影子》', prompt: '影子常常跟着我，就像一条小 ___。', big: '像一条（  ）', emoji: '🐕', ans: '小黑狗', opts: ['小黑狗', '小白兔', '小金鱼', '小花猫'], hint: '黑黑的影子总跟着走', speak: '影子常常跟着我，就像一条什么' },
  { unit: 'cn_1a_u7', tag: '《两件宝》', prompt: '人有两件宝，双手和 ___。', big: '双手和（  ）', emoji: '🧠', ans: '大脑', opts: ['大脑', '双脚', '眼睛', '耳朵'], hint: '双手会做工，大脑会思考', speak: '人有两件宝，双手和什么' },
  { unit: 'cn_1a_u7', tag: '反义词', prompt: '「前」的反义词是谁？', big: '前 ↔ ?', emoji: '👣', ans: '后', opts: ['后', '左', '右', '上'], hint: '前面和后面', speak: '前的反义词是什么' },
  { unit: 'cn_1a_u7', tag: '反义词', prompt: '「左」的反义词是谁？', big: '左 ↔ ?', emoji: '🙌', ans: '右', opts: ['右', '前', '下', '外'], hint: '左手和右手', speak: '左的反义词是什么' },
  { unit: 'cn_1a_u7', tag: '量词', prompt: '一 ___ 星星闪呀闪。', big: '一（  ）星星', emoji: '⭐', ans: '颗', opts: ['颗', '本', '条', '头'], hint: '圆圆小小的用“颗”', speak: '一什么星星' },
  { unit: 'cn_1a_u7', tag: '《小小的船》', prompt: '我在小小的船里坐，只看见闪闪的星星 ___ 的天。', big: '（  ）的天', emoji: '🌌', ans: '蓝蓝', opts: ['蓝蓝', '弯弯', '红红', '黑黑'], hint: '弯弯的月儿，蓝蓝的天', speak: '只看见闪闪的星星什么样的天' },
  { unit: 'cn_1a_u7', tag: '词语搭配', prompt: '选出最合适的叠词：___ 的云朵。', big: '（  ）的云朵', emoji: '☁️', ans: '白白', opts: ['白白', '弯弯', '尖尖', '响响'], hint: '云朵雪白雪白的', speak: '什么样的云朵' },
  { unit: 'cn_1a_u7', tag: '量词', prompt: '一 ___ 小船飘在水面上。', big: '一（  ）小船', emoji: '⛵', ans: '条', opts: ['条', '本', '颗', '双'], hint: '弯弯的小船用“条”或“只”', speak: '一什么小船' },
  { unit: 'cn_1a_u7', tag: '《两件宝》', prompt: '用手又用脑，才能有 ___。', big: '才能有（  ）', emoji: '💡', ans: '创造', opts: ['创造', '睡觉', '零食', '书本'], hint: '动手动脑最聪明', speak: '用手又用脑，才能有什么' },

  // cn_1a_u8 阅读八
  { unit: 'cn_1a_u8', tag: '《比尾巴》', prompt: '谁的尾巴好像一把伞？', big: '尾巴像一把伞 ☂️', emoji: '🐿️', ans: '松鼠', opts: ['松鼠', '猴子', '兔子', '公鸡'], hint: '松鼠大尾巴毛茸茸像降落伞', speak: '谁的尾巴好像一把伞' },
  { unit: 'cn_1a_u8', tag: '《比尾巴》', prompt: '谁的尾巴长？', big: '尾巴长 🐒', emoji: '🐒', ans: '猴子', opts: ['猴子', '兔子', '鸭子', '公鸡'], hint: '小猴子尾巴长长的可以倒挂树枝', speak: '谁的尾巴长' },
  { unit: 'cn_1a_u8', tag: '《乌鸦喝水》', prompt: '乌鸦把一颗颗 ___ 放进瓶子里，水就升高了。', big: '放进（  ）', emoji: '🐦‍⬛', ans: '小石子', opts: ['小石子', '小树叶', '小花瓣', '小羽毛'], hint: '小石子沉到水底把水顶上来', speak: '乌鸦把什么放进瓶子里' },
  { unit: 'cn_1a_u8', tag: '《雨点儿》', prompt: '「数」在「数不清」里怎么读？', big: '数不清', emoji: '🌧️', ans: 'shǔ', opts: ['shǔ', 'shù', 'sǔ', 'zhǔ'], hint: '数东西读第三声 shǔ', speak: '数不清的数怎么读' },
  { unit: 'cn_1a_u8', tag: '量词', prompt: '选对量词：一 ___ 小鸟。', big: '一（  ）小鸟', emoji: '🐦', ans: '只', opts: ['只', '头', '把', '双'], hint: '小鸟、小猫常用“只”', speak: '一什么小鸟' },
  { unit: 'cn_1a_u8', tag: '反义词', prompt: '「长」的反义词是谁？', big: '长 ↔ ?', emoji: '🦒', ans: '短', opts: ['短', '小', '少', '矮'], hint: '猴子尾巴长，兔子尾巴短', speak: '长的反义词是什么' },
  { unit: 'cn_1a_u8', tag: '《比尾巴》', prompt: '孔雀的尾巴最 ___。', big: '孔雀尾巴（  ）', emoji: '🦚', ans: '好看', opts: ['好看', '扁扁', '最短', '透明'], hint: '孔雀开屏五颜六色最好看', speak: '孔雀的尾巴怎么样' },
  { unit: 'cn_1a_u8', tag: '《比尾巴》', prompt: '公鸡的尾巴 ___。', big: '公鸡尾巴（  ）', emoji: '🐓', ans: '弯', opts: ['弯', '短', '扁', '方'], hint: '公鸡大尾羽弯弯的', speak: '公鸡的尾巴是什么样' },
  { unit: 'cn_1a_u8', tag: '量词', prompt: '一 ___ 鸭子在水里游。', big: '一（  ）鸭子', emoji: '🦆', ans: '只', opts: ['只', '朵', '支', '辆'], hint: '鸭子常用“只”', speak: '一什么鸭子' },
  { unit: 'cn_1a_u8', tag: '多音字', prompt: '「长」在「长大」里读什么？', big: '长大', emoji: '🌱', ans: 'zhǎng', opts: ['zhǎng', 'cháng', 'chǎng', 'zhàng'], hint: '生长、长大读 zhǎng', speak: '长大的长怎么读' },

  // cn_1b_u1 下册 识字一（青字族重点强化！）
  { unit: 'cn_1b_u1', tag: '青字族', prompt: '河水 ___ ___ 天气晴。', big: '河水（  ）（  ）', emoji: '💧', ans: '清清', opts: ['清清', '晴晴', '情情', '请请'], hint: '三点水氵跟水有关，是“清”', explain: '河水有水，就用三点水的“清清”；晴晴是日字旁（太阳），情情是竖心旁（心情），请请是言字旁（说话）。', speak: '河水什么清，用哪个字' },
  { unit: 'cn_1b_u1', tag: '青字族', prompt: '今天太阳出来了，天气真 ___！', big: '天气（  ）', emoji: '☀️', ans: '晴', opts: ['晴', '清', '情', '请'], hint: '日字旁跟太阳有关，是“晴”', explain: '天气和太阳有关，用日字旁的“晴”；三点水是清、竖心旁是情、言字旁是请。', speak: '天气晴朗用哪个晴' },
  { unit: 'cn_1b_u1', tag: '青字族', prompt: '___ 问去珠江边怎么走？', big: '（  ）问', emoji: '🙋', ans: '请', opts: ['请', '清', '晴', '情'], hint: '言字旁讠跟说话有关，是“请”', explain: '“问”要开口说话，用言字旁的“请”；三点水清、日字旁晴、竖心旁情都不是。', speak: '请问用哪个请' },
  { unit: 'cn_1b_u1', tag: '青字族', prompt: '做好事，好心 ___。', big: '好心（  ）', emoji: '❤️', ans: '情', opts: ['情', '请', '清', '晴'], hint: '竖心旁忄跟心情有关，是“情”', explain: '心情和心有关，用竖心旁的“情”；言字旁请、三点水清、日字旁晴都跟心无关。', speak: '好心情用哪个情' },
  { unit: 'cn_1b_u1', tag: '青字族', prompt: '保护小青蛙，大眼 ___。', big: '大眼（  ）', emoji: '👀', ans: '睛', opts: ['睛', '清', '晴', '请'], hint: '目字旁跟眼睛有关，是“睛”', explain: '眼睛和“目”有关，用目字旁的“睛”；三点水清、日字旁晴、言字旁请都跟眼睛无关。', speak: '眼睛用哪个睛' },
  { unit: 'cn_1b_u1', tag: '《猜字谜》', prompt: '左边绿，右边红，左右相遇起凉风。（打一字）', big: '禾 + 火 = ?', emoji: '🍂', ans: '秋', opts: ['秋', '春', '夏', '冬'], hint: '禾苗绿、火是红，合起来是“秋”', speak: '禾加火是什么字' },
  { unit: 'cn_1b_u1', tag: '《春夏秋冬》', prompt: '池草青，山花红，鱼出 ___，鸟入林。', big: '鱼出（  ）', emoji: '🐟', ans: '水', opts: ['水', '山', '风', '雨'], hint: '小鱼儿在水里游出来', speak: '鱼出什么，鸟入林' },
  { unit: 'cn_1b_u1', tag: '《姓氏歌》', prompt: '「木子李，弓长 ___」', big: '弓 + 长 = ?', emoji: '📛', ans: '张', opts: ['张', '章', '王', '胡'], hint: '弓和长合起来是“张”', speak: '弓长什么' },
  { unit: 'cn_1b_u1', tag: '《姓氏歌》', prompt: '「古月胡，口天 ___」', big: '口 + 天 = ?', emoji: '🪪', ans: '吴', opts: ['吴', '李', '许', '徐'], hint: '口和天合起来是“吴”', speak: '口天什么' },
  { unit: 'cn_1b_u1', tag: '偏旁辨析', prompt: '“春、晴、早”都有什么偏旁？', big: '日字家族', emoji: '🌞', ans: '日', opts: ['日', '氵', '木', '口'], hint: '跟太阳、时间有关的字常带“日”', speak: '春晴早都有什么偏旁' },

  // cn_1b_u2 下册 阅读二
  { unit: 'cn_1b_u2', tag: '《吃水不忘挖井人》', prompt: '喝水的时候，我们要记住 ___ 的人。', big: '吃水不忘（  ）', emoji: '⛲', ans: '挖井人', opts: ['挖井人', '种花人', '放羊人', '画画人'], hint: '懂得感恩帮助我们的人', speak: '吃水不忘什么人' },
  { unit: 'cn_1b_u2', tag: '反义词', prompt: '「早」的反义词是谁？', big: '早 ↔ ?', emoji: '🌅', ans: '晚', opts: ['晚', '明', '快', '去'], hint: '早上喝早茶，晚上看珠江', speak: '早的反义词是什么' },
  { unit: 'cn_1b_u2', tag: '量词', prompt: '一 ___ 水井在村口。', big: '一（  ）水井', emoji: '💧', ans: '口', opts: ['口', '只', '本', '朵'], hint: '井用“口”，一口井', speak: '一什么水井' },
  { unit: 'cn_1b_u2', tag: '《我多想去看看》', prompt: '遥远的北京城，有一座雄伟的 ___。', big: '雄伟的（  ）', emoji: '🏯', ans: '天安门', opts: ['天安门', '小木屋', '小凉亭', '蘑菇房'], hint: '天安门广场升旗仪式非常壮观', speak: '北京城有一座雄伟的什么' },
  { unit: 'cn_1b_u2', tag: '量词', prompt: '一 ___ 弯弯的小路。', big: '一（  ）小路', emoji: '🛣️', ans: '条', opts: ['条', '头', '颗', '把'], hint: '长长的小路用“条”', speak: '一什么小路' },
  { unit: 'cn_1b_u2', tag: '拼音', prompt: '「春」的正确拼音是？', big: '春', emoji: '🌸', ans: 'chūn', opts: ['chūn', 'cūn', 'chún', 'chōng'], hint: '翘舌音 ch，第一声', speak: '春' },
  { unit: 'cn_1b_u2', tag: '量词', prompt: '一 ___ 洁白的雪莲。', big: '一（  ）雪莲', emoji: '❄️', ans: '朵', opts: ['朵', '口', '头', '双'], hint: '花朵常用“朵”', speak: '一什么雪莲' },
  { unit: 'cn_1b_u2', tag: '量词', prompt: '一 ___ 蔚蓝的天空。', big: '一（  ）天空', emoji: '☁️', ans: '片', opts: ['片', '把', '支', '口'], hint: '广大的天空用“片”', speak: '一什么天空' },
  { unit: 'cn_1b_u2', tag: '词语搭配', prompt: '___ 的天安门，___ 的雪山。', big: '（  ）的雪山', emoji: '🏔️', ans: '洁白', opts: ['洁白', '宽宽', '弯弯', '香香'], hint: '雪山是洁白洁白的', speak: '什么样的雪山' },
  { unit: 'cn_1b_u2', tag: '偏旁', prompt: '「江、河、没」都有什么偏旁？', big: '氵三点水', emoji: '🌊', ans: '氵', opts: ['氵', '亻', '木', '心'], hint: '三点水大多和水有关', speak: '江河没都有什么偏旁' },

  // cn_1b_u3 下册 阅读三
  { unit: 'cn_1b_u3', tag: '《小公鸡和小鸭子》', prompt: '谁最会游泳？', big: '（  ）会游泳', emoji: '🦆', ans: '小鸭子', opts: ['小鸭子', '小公鸡', '小兔子', '小山羊'], hint: '鸭子脚趾间有蹼，最会游泳', speak: '谁最会游泳' },
  { unit: 'cn_1b_u3', tag: '《树和喜鹊》', prompt: '后来这里种了好多树，树和喜鹊都很 ___。', big: '很（  ）', emoji: '🌳', ans: '快乐', opts: ['快乐', '孤单', '生气', '害怕'], hint: '有了邻居和朋友就不孤单啦', speak: '有好多邻居以后树和喜鹊怎样' },
  { unit: 'cn_1b_u3', tag: '反义词', prompt: '「孤单」的反义词是谁？', big: '孤单 ↔ ?', emoji: '🤝', ans: '热闹', opts: ['热闹', '安静', '小小', '慢慢'], hint: '很多朋友在一起就很热闹', speak: '孤单的反义词' },
  { unit: 'cn_1b_u3', tag: '《怎么都快乐》', prompt: '两个人可以打 ___。', big: '两个人打（  ）', emoji: '🏸', ans: '羽毛球', opts: ['羽毛球', '拔河', '接力', '足球赛'], hint: '打羽毛球刚好两个人对打', speak: '两个人适合玩什么' },
  { unit: 'cn_1b_u3', tag: '量词', prompt: '选对量词：一 ___ 喜鹊。', big: '一（  ）喜鹊', emoji: '🐦', ans: '只', opts: ['只', '头', '颗', '双'], hint: '小鸟喜鹊用“只”', speak: '一什么喜鹊' },
  { unit: 'cn_1b_u3', tag: '反义词', prompt: '「开」的反义词是谁？', big: '开 ↔ ?', emoji: '🚪', ans: '关', opts: ['关', '出', '黑', '晚'], hint: '开门和关门', speak: '开的反义词是什么' },
  { unit: 'cn_1b_u3', tag: '《小公鸡和小鸭子》', prompt: '小公鸡尖嘴巴，最擅长捉 ___。', big: '捉（  ）', emoji: '🐓', ans: '虫子', opts: ['虫子', '小鱼', '月亮', '风筝'], hint: '公鸡嘴巴尖尖好捉虫', speak: '小公鸡擅长捉什么' },
  { unit: 'cn_1b_u3', tag: '多音字', prompt: '「快乐」的「乐」读什么？', big: '快乐', emoji: '😄', ans: 'lè', opts: ['lè', 'yuè', 'luò', 'rè'], hint: '开心快乐读 lè，音乐读 yuè', speak: '快乐的乐怎么读' },
  { unit: 'cn_1b_u3', tag: '多音字', prompt: '「音乐」的「乐」读什么？', big: '音乐', emoji: '🎵', ans: 'yuè', opts: ['yuè', 'lè', 'yào', 'luè'], hint: '音乐的乐读 yuè', speak: '音乐的乐怎么读' },
  { unit: 'cn_1b_u3', tag: '词语', prompt: '“静悄悄”表示什么意思？', big: '静悄悄', emoji: '🤫', ans: '非常安静', opts: ['非常安静', '非常热闹', '非常开心', '非常快'], hint: '一点声音也没有', speak: '静悄悄是什么意思' },

  // cn_1b_u4 下册 阅读四
  { unit: 'cn_1b_u4', tag: '《静夜思》', prompt: '床前明月 ___，疑是地上霜。', big: '床前明月（  ）', emoji: '🌙', ans: '光', opts: ['光', '花', '风', '雨'], hint: '李白的《静夜思》', speak: '床前明月什么' },
  { unit: 'cn_1b_u4', tag: '《静夜思》', prompt: '举头望明月，低头思 ___ 乡。', big: '低头思（  ）乡', emoji: '🌕', ans: '故', opts: ['故', '古', '家', '老'], hint: '故乡就是家乡', speak: '举头望明月，低头思什么乡' },
  { unit: 'cn_1b_u4', tag: '《夜色》', prompt: '后来和爸爸去散步，发现花草都像白天一样 ___。', big: '像白天一样（  ）', emoji: '🌌', ans: '微笑', opts: ['微笑', '哭泣', '打架', '睡觉'], hint: '勇敢看看夜晚，其实很美', speak: '晚上散步花草像什么' },
  { unit: 'cn_1b_u4', tag: '《端午粽》', prompt: '外婆包的粽子是用青青的 ___ 包的。', big: '青青的（  ）', emoji: '🫔', ans: '箬竹叶', opts: ['箬竹叶', '大荷花', '小苹果', '小红枣'], hint: '竹叶清香包糯米和红枣', speak: '粽子是用什么叶子包的' },
  { unit: 'cn_1b_u4', tag: '反义词', prompt: '「黑」的反义词是谁？', big: '黑 ↔ ?', emoji: '🐼', ans: '白', opts: ['白', '亮', '红', '新'], hint: '夜晚黑，白云白', speak: '黑的反义词是什么' },
  { unit: 'cn_1b_u4', tag: '反义词', prompt: '「远」的反义词是谁？', big: '远 ↔ ?', emoji: '🔭', ans: '近', opts: ['近', '高', '低', '慢'], hint: '月亮很远，床头很近', speak: '远的反义词是什么' },
  { unit: 'cn_1b_u4', tag: '《静夜思》', prompt: '《静夜思》的作者是哪位大诗人？', big: '诗人是谁？', emoji: '📜', ans: '李白', opts: ['李白', '杜甫', '白居易', '杨万里'], hint: '诗仙李白写了《静夜思》', speak: '静夜思的作者是谁' },
  { unit: 'cn_1b_u4', tag: '《端午粽》', prompt: '吃粽子是为了纪念哪位爱国诗人？', big: '端午节 🫔', emoji: '🛶', ans: '屈原', opts: ['屈原', '李白', '苏轼', '孟浩然'], hint: '端午赛龙舟吃粽子纪念屈原', speak: '吃粽子纪念谁' },
  { unit: 'cn_1b_u4', tag: '反义词', prompt: '「低头」的反义词是？', big: '低头 ↔ ?', emoji: '🙆', ans: '举头', opts: ['举头', '拍手', '奔跑', '坐下'], hint: '举头望明月，低头思故乡', speak: '低头的反义词是什么' },
  { unit: 'cn_1b_u4', tag: '量词', prompt: '一 ___ 圆圆的明月。', big: '一（  ）明月', emoji: '🌕', ans: '轮', opts: ['轮', '支', '头', '双'], hint: '圆圆的月亮像车轮，用“轮”', speak: '一什么明月' },

  // cn_1b_u5 下册 识字五
  { unit: 'cn_1b_u5', tag: '《动物儿歌》', prompt: '蜻蜓半空展翅飞，___ 花间捉迷藏。', big: '（  ）花间捉迷藏', emoji: '🦋', ans: '蝴蝶', opts: ['蝴蝶', '蚯蚓', '蚂蚁', '蜘蛛'], hint: '爱在花丛中飞的是蝴蝶', speak: '谁在花间捉迷藏' },
  { unit: 'cn_1b_u5', tag: '《动物儿歌》', prompt: '「蜻、蝶、蚂、蚁、蜘、蛛」都有什么偏旁？', big: '虫字旁！', emoji: '🐜', ans: '虫', opts: ['虫', '木', '氵', '口'], hint: '带虫字旁的字大多跟小虫子有关', speak: '这些字都有什么偏旁' },
  { unit: 'cn_1b_u5', tag: '《古对今》', prompt: '古对今，圆对 ___。', big: '圆对（  ）', emoji: '⬜', ans: '方', opts: ['方', '大', '小', '多'], hint: '圆和方相对', speak: '古对今，圆对什么' },
  { unit: 'cn_1b_u5', tag: '《古对今》', prompt: '严寒对 ___，春暖对秋凉。', big: '严寒对（  ）', emoji: '☀️', ans: '酷暑', opts: ['酷暑', '秋风', '白云', '细雨'], hint: '冬天严寒，夏天酷暑', speak: '严寒对什么' },
  { unit: 'cn_1b_u5', tag: '《操场上》', prompt: '哪个活动要用「脚」踢？', big: '操场上运动 ⚽', emoji: '⚽', ans: '踢足球', opts: ['踢足球', '拍皮球', '打排球', '丢沙包'], hint: '足字旁多跟脚有关', speak: '哪个活动要用脚踢' },
  { unit: 'cn_1b_u5', tag: '《人之初》', prompt: '人之初，性本 ___。', big: '人之初，性本（  ）', emoji: '📜', ans: '善', opts: ['善', '美', '高', '快'], hint: '《三字经》开篇第一句', speak: '人之初，性本什么' },
  { unit: 'cn_1b_u5', tag: '《操场上》', prompt: '“打球、拔河、拍皮球”都有什么偏旁？', big: '扌提手旁', emoji: '✋', ans: '扌', opts: ['扌', '足', '氵', '艹'], hint: '和手的动作有关常带提手旁', speak: '打拔拍都有什么偏旁' },
  { unit: 'cn_1b_u5', tag: '《动物儿歌》', prompt: '蜘蛛房前 ___。', big: '蜘蛛房前（  ）', emoji: '🕸️', ans: '结网忙', opts: ['结网忙', '运食粮', '造宫殿', '游得欢'], hint: '蜘蛛爱在屋檐下结网', speak: '蜘蛛房前干什么' },
  { unit: 'cn_1b_u5', tag: '《古对今》', prompt: '朝霞对 ___。', big: '朝霞对（  ）', emoji: '🌅', ans: '夕阳', opts: ['夕阳', '冰雪', '秋霜', '桃李'], hint: '早晨对傍晚，朝霞对夕阳', speak: '朝霞对什么' },
  { unit: 'cn_1b_u5', tag: '《人之初》', prompt: '玉不琢，不成 ___。', big: '不成（  ）', emoji: '💎', ans: '器', opts: ['器', '人', '山', '水'], hint: '玉石需要雕琢才能成为美器', speak: '玉不琢，不成什么' },

  // cn_1b_u6 下册 阅读六
  { unit: 'cn_1b_u6', tag: '《池上》', prompt: '小娃撑小艇，偷采白 ___ 回。', big: '偷采白（  ）回', emoji: '🪷', ans: '莲', opts: ['莲', '花', '鱼', '果'], hint: '白居易的《池上》，小娃采白莲', speak: '小娃撑小艇，偷采白什么回' },
  { unit: 'cn_1b_u6', tag: '《小池》', prompt: '小荷才露尖尖角，早有 ___ 立上头。', big: '早有（  ）立上头', emoji: '🪷', ans: '蜻蜓', opts: ['蜻蜓', '蝴蝶', '青蛙', '小鸟'], hint: '杨万里《小池》，小蜻蜓停在荷花上', speak: '小荷才露尖尖角，早有什么立上头' },
  { unit: 'cn_1b_u6', tag: '《荷叶圆圆》', prompt: '小青蛙说：“荷叶是我的 ___！”', big: '荷叶是我的（  ）', emoji: '🐸', ans: '歌台', opts: ['歌台', '摇篮', '停机坪', '凉伞'], hint: '小青蛙蹲在荷叶上呱呱唱歌', speak: '小青蛙说荷叶是我的什么' },
  { unit: 'cn_1b_u6', tag: '《要下雨了》', prompt: '要下雨了，燕子会飞得 ___。', big: '燕子飞得很（  ）', emoji: '🐦', ans: '低', opts: ['低', '高', '远', '慢'], hint: '空气潮湿虫子飞得低，燕子低飞捉虫', speak: '要下雨了燕子飞得高还是低' },
  { unit: 'cn_1b_u6', tag: '《浪花》', prompt: '悄悄走来挠挠我的小脚丫的是 ___。', big: '海边踩（  ）', emoji: '🌊', ans: '浪花', opts: ['浪花', '白云', '泥土', '落叶'], hint: '课本新编课文《浪花》', speak: '悄悄挠小脚丫的是什么' },
  { unit: 'cn_1b_u6', tag: '反义词', prompt: '「高」的反义词是谁？', big: '高 ↔ ?', emoji: '🗼', ans: '矮', opts: ['矮', '小', '短', '少'], hint: '广州塔很高，小草很矮', speak: '高的反义词是什么' },
  { unit: 'cn_1b_u6', tag: '《荷叶圆圆》', prompt: '小水珠说：“荷叶是我的 ___。”', big: '小水珠的（  ）', emoji: '💧', ans: '摇篮', opts: ['摇篮', '歌台', '凉伞', '停机坪'], hint: '水珠在荷叶上滚来滚去像摇篮', speak: '小水珠说荷叶是我的什么' },
  { unit: 'cn_1b_u6', tag: '《荷叶圆圆》', prompt: '小蜻蜓说：“荷叶是我的 ___。”', big: '小蜻蜓的（  ）', emoji: '🪰', ans: '停机坪', opts: ['停机坪', '摇篮', '歌台', '凉伞'], hint: '蜻蜓展开透明翅膀像小飞机', speak: '小蜻蜓说荷叶是我的什么' },
  { unit: 'cn_1b_u6', tag: '《要下雨了》', prompt: '要下雨了，小鱼游到 ___ 透气。', big: '游到（  ）', emoji: '🐟', ans: '水面上', opts: ['水面上', '树顶上', '泥土里', '草地上'], hint: '水里闷热，小鱼浮出水面呼吸', speak: '要下雨了小鱼游到哪里' },
  { unit: 'cn_1b_u6', tag: '量词', prompt: '一 ___ 漂亮的荷花。', big: '一（  ）荷花', emoji: '🪷', ans: '朵', opts: ['朵', '只', '本', '双'], hint: '花朵用“朵”', speak: '一什么荷花' },

  // cn_1b_u7 下册 阅读七
  { unit: 'cn_1b_u7', tag: '《文具的家》', prompt: '贝贝把铅笔、橡皮放进它们的家——___。', big: '文具的家是（  ）', emoji: '✏️', ans: '文具盒', opts: ['文具盒', '饭碗', '冰箱', '衣柜'], hint: '每天收好文具不丢三落四', speak: '文具的家是什么' },
  { unit: 'cn_1b_u7', tag: '《一分钟》', prompt: '元元多睡了 1 分钟，结果迟到了 ___ 分钟。', big: '迟到了（  ）分钟', emoji: '⏰', ans: '20', opts: ['20', '2', '5', '1'], hint: '珍惜每一分钟！', speak: '元元多睡了一分钟，结果迟到了几分钟' },
  { unit: 'cn_1b_u7', tag: '《动物王国开大会》', prompt: '发通知要说清楚时间、地点、___。', big: '通知要素', emoji: '📣', ans: '几点钟', opts: ['几点钟', '天气', '颜色', '身高'], hint: '说清具体时间大家才能准时到', speak: '通知里要说清楚什么' },
  { unit: 'cn_1b_u7', tag: '《小猴子下山》', prompt: '小猴子最后空着手回家，因为 ___。', big: '见一个爱一个 🐒', emoji: '🌽', ans: '老是扔旧找新', opts: ['老是扔旧找新', '天黑下雨了', '篮子太小', '睡着了'], hint: '做事要专一，有始有终', speak: '小猴子为什么最后空着手回家' },
  { unit: 'cn_1b_u7', tag: '量词', prompt: '选对量词：一 ___ 铅笔。', big: '一（  ）铅笔', emoji: '✏️', ans: '支', opts: ['支', '本', '把', '双'], hint: '细细的笔用“支”', speak: '一什么铅笔' },
  { unit: 'cn_1b_u7', tag: '反义词', prompt: '「快」的反义词是谁？', big: '快 ↔ ?', emoji: '🐢', ans: '慢', opts: ['慢', '轻', '短', '少'], hint: '小兔快，乌龟慢', speak: '快的反义词是什么' },
  { unit: 'cn_1b_u7', tag: '《小猴子下山》', prompt: '小猴子先掰玉米，再摘 ___，后来抱西瓜。', big: '再摘（  ）', emoji: '🍑', ans: '桃子', opts: ['桃子', '香蕉', '葡萄', '荔枝'], hint: '掰玉米 → 摘桃子 → 抱西瓜 → 追兔子', speak: '小猴子掰完玉米摘什么' },
  { unit: 'cn_1b_u7', tag: '量词', prompt: '一 ___ 大大的西瓜。', big: '一（  ）西瓜', emoji: '🍉', ans: '个', opts: ['个', '支', '双', '条'], hint: '又大又圆的西瓜用“个”', speak: '一什么西瓜' },
  { unit: 'cn_1b_u7', tag: '量词', prompt: '一 ___ 红红的橡皮。', big: '一（  ）橡皮', emoji: '🧽', ans: '块', opts: ['块', '条', '口', '双'], hint: '方方的橡皮用“块”', speak: '一什么橡皮' },
  { unit: 'cn_1b_u7', tag: '反义词', prompt: '「新」的反义词是？', big: '新 ↔ ?', emoji: '🆕', ans: '旧', opts: ['旧', '短', '远', '高'], hint: '新文具和旧文具', speak: '新的反义词是什么' },

  // cn_1b_u8 下册 阅读八
  { unit: 'cn_1b_u8', tag: '《棉花姑娘》', prompt: '谁帮棉花姑娘治好了叶子上的蚜虫？', big: '捉蚜虫小医生 🐞', emoji: '🐞', ans: '七星瓢虫', opts: ['七星瓢虫', '燕子', '啄木鸟', '青蛙'], hint: '身上有七个小黑点的益虫', speak: '谁帮棉花姑娘治好了蚜虫' },
  { unit: 'cn_1b_u8', tag: '《咕咚》', prompt: '湖里传来“咕咚”一声，原来只是 ___ 掉进水里了。', big: '“咕咚”其实是？', emoji: '🥭', ans: '木瓜', opts: ['木瓜', '大老虎', '大象', '狮子'], hint: '遇到事情要亲自看一看', speak: '咕咚声原来是什么掉水里了' },
  { unit: 'cn_1b_u8', tag: '《小壁虎借尾巴》', prompt: '小壁虎没借到尾巴，回家一看自己 ___。', big: '小壁虎的尾巴？', emoji: '🦎', ans: '长出新尾巴了', opts: ['长出新尾巴了', '变长了', '会飞了', '不见了'], hint: '壁虎断尾后可以再生哦', speak: '小壁虎后来怎么有尾巴的' },
  { unit: 'cn_1b_u8', tag: '《棉花姑娘》', prompt: '啄木鸟专门捉 ___ 里的害虫。', big: '啄木鸟医生 🌳', emoji: '🌳', ans: '树干', opts: ['树干', '空中', '田里', '水中'], hint: '森林医生啄木鸟', speak: '啄木鸟捉哪里的害虫' },
  { unit: 'cn_1b_u8', tag: '量词', prompt: '选对量词：一 ___ 叶子。', big: '一（  ）叶子', emoji: '🍃', ans: '片', opts: ['片', '颗', '头', '双'], hint: '扁扁薄薄的叶子用“片”', speak: '一什么叶子' },
  { unit: 'cn_1b_u8', tag: '量词', prompt: '选对量词：一 ___ 虾饺（广州早茶）。', big: '一（  ）虾饺', emoji: '🥟', ans: '笼', opts: ['笼', '双', '把', '本'], hint: '早茶点心装在竹蒸笼里叫一笼', speak: '一什么虾饺' },
  { unit: 'cn_1b_u8', tag: '《小壁虎借尾巴》', prompt: '小鱼用尾巴来 ___。', big: '小鱼尾巴的作用', emoji: '🐟', ans: '拨水', opts: ['拨水', '赶蝇子', '掌握方向', '爬树'], hint: '小鱼拨水、老牛赶蝇子、燕子掌握方向', speak: '小鱼用尾巴干什么' },
  { unit: 'cn_1b_u8', tag: '《小壁虎借尾巴》', prompt: '老黄牛用尾巴来 ___。', big: '老牛尾巴的作用', emoji: '🐂', ans: '赶蝇子', opts: ['赶蝇子', '拨水', '跳远', '唱歌'], hint: '摇晃尾巴把苍蝇赶跑', speak: '老牛用尾巴干什么' },
  { unit: 'cn_1b_u8', tag: '《棉花姑娘》', prompt: '燕子专门捉 ___ 飞的害虫。', big: '燕子小医生', emoji: '🐦', ans: '空中', opts: ['空中', '树干', '水底', '地下'], hint: '燕子在空中飞着捉小虫', speak: '燕子捉哪里的害虫' },
  { unit: 'cn_1b_u8', tag: '《棉花姑娘》', prompt: '青蛙专门捉 ___ 里的害虫。', big: '青蛙小卫士', emoji: '🐸', ans: '田里', opts: ['田里', '树干', '空中', '云上'], hint: '青蛙守护稻田捉害虫', speak: '青蛙捉哪里的害虫' },
];

// ==================== 语文拼音专项题库（声调 / 声母 / 韵母 / 整体认读） ====================
const CN_PINYIN_BANK = [
  { unit: 'cn_1a_u1', kind: 'tone', char: '天', emoji: '🌤️', prompt: '听读音，给「天」选出带正确声调的拼音：', ans: 'tiān', opts: ['tiān', 'tián', 'tiǎn', 'tiàn'], hint: '第一声平平读 tiān', speak: '天，tiān' },
  { unit: 'cn_1a_u1', kind: 'tone', char: '地', emoji: '🌍', prompt: '「地（土地）」的正确声调拼音是？', ans: 'dì', opts: ['dì', 'dī', 'dí', 'dǐ'], hint: '第四声有力往下落 dì', speak: '地，土地的 dì' },
  { unit: 'cn_1a_u2', kind: 'part', char: 'bà', emoji: '👨', prompt: '「bà」这个音节的声母是？', ans: 'b', opts: ['b', 'p', 'd', 'a'], hint: 'bà 的前面是声母 b，后面是韵母 à', speak: 'bà' },
  { unit: 'cn_1a_u2', kind: 'tone', char: '米', emoji: '🍚', prompt: '选出「米」的正确声调拼音：', ans: 'mǐ', opts: ['mǐ', 'mī', 'mí', 'mì'], hint: '第三声拐个弯读 mǐ', speak: '米' },
  { unit: 'cn_1a_u2', kind: 'part', char: 'lǜ', emoji: '🌿', prompt: '「lǜ（绿色）」的韵母是？', ans: 'ü', opts: ['ü', 'u', 'i', 'e'], hint: 'l 和 ü 拼不去掉两点！', speak: '绿色的绿' },
  { unit: 'cn_1a_u3', kind: 'part', char: 'zhú', emoji: '🎋', prompt: '下面哪一个是翘舌音？', ans: 'zh', opts: ['zh', 'z', 'c', 's'], hint: '带 h 的 zh ch sh r 是翘舌音！', speak: 'zhú' },
  { unit: 'cn_1a_u3', kind: 'part', char: 'yǔ', emoji: '🌧️', prompt: '下面哪一个是整体认读音节？', ans: 'yu', opts: ['yu', 'ju', 'qu', 'hu'], hint: 'zi ci si, zhi chi shi ri, yi wu yu 都是整体认读', speak: 'yǔ' },
  { unit: 'cn_1a_u4', kind: 'part', char: 'fēng', emoji: '🍃', prompt: '「fēng」的韵母是前鼻音还是后鼻音？', ans: '后鼻音 eng', opts: ['后鼻音 eng', '前鼻音 en', '单韵母 e', '复韵母 ei'], hint: '末尾带 ng 的都是后鼻音！', speak: 'fēng' },
  { unit: 'cn_1a_u4', kind: 'tone', char: '云', emoji: '☁️', prompt: '给「云」选出正确拼音：', ans: 'yún', opts: ['yún', 'yūn', 'yǔn', 'yùn'], hint: '第二声往上扬 yún', speak: '云' },
  { unit: 'cn_1a_u5', kind: 'tone', char: '船', emoji: '⛵', prompt: '「船」的正确拼音是？', ans: 'chuán', opts: ['chuán', 'chuān', 'chuǎn', 'cuán'], hint: '翘舌 ch + 介母 u + 前鼻音 án', speak: '船' },
  { unit: 'cn_1a_u6', kind: 'tone', char: '旗', emoji: '🚩', prompt: '「国旗」的「旗」怎么标声调？', ans: 'qí', opts: ['qí', 'qī', 'qǐ', 'qì'], hint: '第二声 qí', speak: '旗' },
  { unit: 'cn_1a_u7', kind: 'tone', char: '星', emoji: '⭐', prompt: '「星星」的正确读音是？', ans: 'xīng', opts: ['xīng', 'xīn', 'xíng', 'qīng'], hint: '后鼻音 ing，第一声', speak: '星' },
  { unit: 'cn_1a_u8', kind: 'tone', char: '石', emoji: '🪨', prompt: '「小石子」的「石」读几声？', ans: 'shí（二声）', opts: ['shí（二声）', 'shī（一声）', 'shǐ（三声）', 'shì（四声）'], hint: '翘舌 sh + 第二声', speak: '石' },
  { unit: 'cn_1b_u1', kind: 'tone', char: '晴', emoji: '☀️', prompt: '「晴天」的「晴」拼音是？', ans: 'qíng', opts: ['qíng', 'qīng', 'qǐng', 'qìng'], hint: '青字族韵母都是 ing，晴读第二声', speak: '晴' },
  { unit: 'cn_1b_u2', kind: 'tone', char: '井', emoji: '⛲', prompt: '「水井」的「井」拼音是？', ans: 'jǐng', opts: ['jǐng', 'jǐn', 'jīng', 'jìng'], hint: '后鼻音 ing，第三声', speak: '井' },
  { unit: 'cn_1b_u3', kind: 'tone', char: '树', emoji: '🌳', prompt: '「大树」的「树」拼音是？', ans: 'shù', opts: ['shù', 'sù', 'shǔ', 'shú'], hint: '翘舌 sh，第四声', speak: '树' },
  { unit: 'cn_1b_u4', kind: 'tone', char: '思', emoji: '💭', prompt: '「静夜思」的「思」是平舌音，读？', ans: 'sī', opts: ['sī', 'shī', 'sí', 'sǐ'], hint: '整体认读音节 si，第一声', speak: '思' },
  { unit: 'cn_1b_u5', kind: 'tone', char: '虫', emoji: '🐛', prompt: '「虫子」的「虫」拼音是？', ans: 'chóng', opts: ['chóng', 'cóng', 'chón', 'chōng'], hint: '翘舌 ch + 后鼻音 óng', speak: '虫' },
  { unit: 'cn_1b_u6', kind: 'tone', char: '荷', emoji: '🪷', prompt: '「荷叶」的「荷」正确拼音是？', ans: 'hé', opts: ['hé', 'hē', 'hě', 'hè'], hint: '第二声 hé', speak: '荷' },
  { unit: 'cn_1b_u7', kind: 'tone', char: '钟', emoji: '⏰', prompt: '「分钟」的「钟」拼音是？', ans: 'zhōng', opts: ['zhōng', 'zōng', 'zhōn', 'zhóng'], hint: '翘舌 zh + 后鼻音 ōng', speak: '钟' },
  { unit: 'cn_1b_u8', kind: 'tone', char: '瓢', emoji: '🐞', prompt: '「七星瓢虫」的「瓢」拼音是？', ans: 'piáo', opts: ['piáo', 'piāo', 'piǎo', 'biáo'], hint: '送气音 p + i + áo', speak: '瓢' },
];

// ==================== 语文拼读工坊（声母 + 韵母 + 声调碰撞合体） ====================
const CN_BLEND_BANK = [
  // 1A
  { unit: 'cn_1a_u1', initial: 'r', final: 'i', toneFinal: 'ì', syllable: 'rì', char: '日', word: '日出', emoji: '☀️', tip: 'r 轻短，ì 响亮第四声！', distractors: ['月', '山', '火'] },
  { unit: 'cn_1a_u1', initial: 'sh', final: 'an', toneFinal: 'ān', syllable: 'shān', char: '山', word: '白云山', emoji: '⛰️', tip: '翘舌 sh + 前鼻音 ān，轻轻一碰！', distractors: ['水', '口', '土'] },
  { unit: 'cn_1a_u1', initial: 'h', medial: 'u', final: 'o', toneFinal: 'ǒ', syllable: 'huǒ', char: '火', word: '火苗', emoji: '🔥', tip: '三拼音节：声轻介快韵母响！', distractors: ['山', '木', '天'] },

  { unit: 'cn_1a_u2', initial: 'b', final: 'a', toneFinal: 'ā', syllable: 'bā', char: '八', word: '八个', emoji: '8️⃣', tip: '前音轻短后音重，两音相连猛一碰！', distractors: ['爸', '妈', '马'] },
  { unit: 'cn_1a_u2', initial: 'm', final: 'a', toneFinal: 'ǎ', syllable: 'mǎ', char: '马', word: '小马', emoji: '🐴', tip: 'm 轻短 + 第三声 ǎ 拐个弯！', distractors: ['妈', '爸', '米'] },
  { unit: 'cn_1a_u2', initial: 'd', final: 'a', toneFinal: 'à', syllable: 'dà', char: '大', word: '大象', emoji: '🐘', tip: 'd + à 快速连读成 dà！', distractors: ['小', '马', '你'] },
  { unit: 'cn_1a_u2', initial: 'n', final: 'i', toneFinal: 'ǐ', syllable: 'nǐ', char: '你', word: '你好', emoji: '👋', tip: '鼻音 n + 第三声 ǐ！', distractors: ['路', '大', '妈'] },

  { unit: 'cn_1a_u3', initial: 'g', medial: 'u', final: 'a', toneFinal: 'ā', syllable: 'guā', char: '瓜', word: '西瓜', emoji: '🍉', tip: '三拼音节：g-u-ā 一口气滑过去！', distractors: ['花', '竹', '草'] },
  { unit: 'cn_1a_u3', initial: 'h', medial: 'u', final: 'a', toneFinal: 'ā', syllable: 'huā', char: '花', word: '木棉花', emoji: '🌺', tip: '声轻 h，介快 u，韵母响 ā！', distractors: ['瓜', '手', '竹'] },
  { unit: 'cn_1a_u3', initial: 'zh', final: 'u', toneFinal: 'ú', syllable: 'zhú', char: '竹', word: '竹叶', emoji: '🎋', tip: '舌尖翘起发 zh，接上 ú！', distractors: ['草', '花', '水'] },
  { unit: 'cn_1a_u3', initial: 'c', final: 'ao', toneFinal: 'ǎo', syllable: 'cǎo', char: '草', word: '小草', emoji: '🌱', tip: '平舌 c + 复韵母 ǎo！', distractors: ['竹', '手', '瓜'] },

  { unit: 'cn_1a_u4', initial: 'f', final: 'eng', toneFinal: 'ēng', syllable: 'fēng', char: '风', word: '春风', emoji: '🍃', tip: '后鼻音 eng，舌根往后抬！', distractors: ['雨', '云', '鸟'] },
  { unit: 'cn_1a_u4', initial: 'n', medial: 'i', final: 'ao', toneFinal: 'ǎo', syllable: 'niǎo', char: '鸟', word: '小鸟', emoji: '🐦', tip: 'n-i-ǎo 三拼音节顺口滑！', distractors: ['虫', '风', '星'] },
  { unit: 'cn_1a_u4', initial: 'x', final: 'ing', toneFinal: 'īng', syllable: 'xīng', char: '星', word: '星星', emoji: '⭐', tip: '声母 x + 后鼻音 īng！', distractors: ['月', '云', '鸟'] },

  { unit: 'cn_1a_u5', initial: 'q', final: 'iu', toneFinal: 'iū', syllable: 'qiū', char: '秋', word: '秋天', emoji: '🍂', tip: 'i u 并列标在后，所以标在 ū 上！', distractors: ['叶', '飞', '江'] },
  { unit: 'cn_1a_u5', initial: 'f', final: 'ei', toneFinal: 'ēi', syllable: 'fēi', char: '飞', word: '飞翔', emoji: '🕊️', tip: 'f + ēi 快速一碰成 fēi！', distractors: ['秋', '鹅', '冬'] },
  { unit: 'cn_1a_u6', initial: 'm', final: 'ing', toneFinal: 'íng', syllable: 'míng', char: '明', word: '光明', emoji: '☀️', tip: '日月明，m + íng → míng！', distractors: ['林', '众', '书'] },
  { unit: 'cn_1a_u6', initial: 'sh', final: 'u', toneFinal: 'ū', syllable: 'shū', char: '书', word: '书包', emoji: '📘', tip: '翘舌 sh + ū → shū！', distractors: ['包', '笔', '尺'] },
  { unit: 'cn_1a_u7', initial: 'ch', medial: 'u', final: 'an', toneFinal: 'án', syllable: 'chuán', char: '船', word: '小船', emoji: '⛵', tip: '三拼音节 ch-u-án！', distractors: ['月', '天', '星'] },
  { unit: 'cn_1a_u7', initial: 'b', final: 'ao', toneFinal: 'ǎo', syllable: 'bǎo', char: '宝', word: '两件宝', emoji: '💎', tip: 'b + ǎo → bǎo！', distractors: ['脑', '手', '工'] },
  { unit: 'cn_1a_u8', initial: 'b', final: 'i', toneFinal: 'ǐ', syllable: 'bǐ', char: '比', word: '比尾巴', emoji: '⚖️', tip: 'b + ǐ → bǐ！', distractors: ['长', '短', '把'] },
  { unit: 'cn_1a_u8', initial: 'w', final: 'a', toneFinal: 'ā', syllable: 'wā', char: '蛙', word: '青蛙', emoji: '🐸', tip: 'w + ā → wā！', distractors: ['猫', '鸭', '鸟'] },

  // 1B
  { unit: 'cn_1b_u1', initial: 'q', final: 'ing', toneFinal: 'īng', syllable: 'qīng', char: '青', word: '青蛙', emoji: '🐸', tip: '青字族声旁，q + īng → qīng！', distractors: ['晴', '请', '情'] },
  { unit: 'cn_1b_u1', initial: 'q', final: 'ing', toneFinal: 'íng', syllable: 'qíng', char: '晴', word: '晴天', emoji: '☀️', tip: '太阳出来读二声 qíng！', distractors: ['青', '请', '清'] },
  { unit: 'cn_1b_u1', initial: 'q', final: 'ing', toneFinal: 'ǐng', syllable: 'qǐng', char: '请', word: '请问', emoji: '🙋', tip: '礼貌说话读三声 qǐng！', distractors: ['青', '晴', '情'] },

  { unit: 'cn_1b_u2', initial: 'j', final: 'ing', toneFinal: 'ǐng', syllable: 'jǐng', char: '井', word: '水井', emoji: '⛲', tip: 'j + ǐng → jǐng！', distractors: ['江', '京', '村'] },
  { unit: 'cn_1b_u2', initial: 'ch', final: 'un', toneFinal: 'ūn', syllable: 'chūn', char: '春', word: '春天', emoji: '🌸', tip: '翘舌 ch + ūn → chūn！', distractors: ['秋', '冬', '夏'] },
  { unit: 'cn_1b_u3', initial: 'sh', final: 'u', toneFinal: 'ù', syllable: 'shù', char: '树', word: '大树', emoji: '🌳', tip: '翘舌 sh + 第四声 ù！', distractors: ['草', '花', '叶'] },
  { unit: 'cn_1b_u3', initial: 'k', medial: 'u', final: 'ai', toneFinal: 'ài', syllable: 'kuài', char: '快', word: '快乐', emoji: '😄', tip: '三拼音节 k-u-ài！', distractors: ['慢', '好', '乐'] },
  { unit: 'cn_1b_u4', initial: 'g', medial: 'u', final: 'ang', toneFinal: 'āng', syllable: 'guāng', char: '光', word: '月光', emoji: '🌙', tip: '三拼音节 g-u-āng！', distractors: ['床', '霜', '乡'] },
  { unit: 'cn_1b_u4', initial: 'g', final: 'u', toneFinal: 'ù', syllable: 'gù', char: '故', word: '故乡', emoji: '🏡', tip: 'g + ù → gù！', distractors: ['月', '头', '夜'] },
  { unit: 'cn_1b_u5', initial: 'f', final: 'ang', toneFinal: 'āng', syllable: 'fāng', char: '方', word: '圆和方', emoji: '⬜', tip: '后鼻音 ang，f + āng！', distractors: ['圆', '古', '今'] },
  { unit: 'cn_1b_u5', initial: 'p', final: 'ao', toneFinal: 'ǎo', syllable: 'pǎo', char: '跑', word: '跑步', emoji: '🏃', tip: 'p + ǎo → pǎo！', distractors: ['跳', '踢', '拍'] },
  { unit: 'cn_1b_u6', initial: 'l', medial: 'i', final: 'an', toneFinal: 'án', syllable: 'lián', char: '莲', word: '白莲', emoji: '🪷', tip: '三拼音节 l-i-án！', distractors: ['池', '鱼', '蛙'] },
  { unit: 'cn_1b_u6', initial: 'd', final: 'i', toneFinal: 'ī', syllable: 'dī', char: '低', word: '低飞', emoji: '🐦', tip: 'd + ī → dī！', distractors: ['高', '近', '远'] },
  { unit: 'cn_1b_u7', initial: 'b', final: 'ao', toneFinal: 'āo', syllable: 'bāo', char: '包', word: '书包', emoji: '🎒', tip: 'b + āo → bāo！', distractors: ['笔', '尺', '刀'] },
  { unit: 'cn_1b_u7', initial: 'zh', final: 'ong', toneFinal: 'ōng', syllable: 'zhōng', char: '钟', word: '分钟', emoji: '⏰', tip: '翘舌 zh + 后鼻音 ōng！', distractors: ['分', '时', '秒'] },
  { unit: 'cn_1b_u8', initial: 'x', final: 'ing', toneFinal: 'īng', syllable: 'xīng', char: '星', word: '七星瓢虫', emoji: '🐞', tip: 'x + īng → xīng！', distractors: ['虫', '鸟', '蛙'] },
  { unit: 'cn_1b_u8', initial: 'p', final: 'a', toneFinal: 'à', syllable: 'pà', char: '怕', word: '不怕', emoji: '🛡️', tip: 'p + à → pà！', distractors: ['吓', '跑', '跟'] },
];

// ==================== 语文田字格书写字库（精确笔画数 + 笔顺口诀！） ====================
const CN_TRACE_BANK = [
  // 1A
  { unit: 'cn_1a_u1', char: '一', pinyin: 'yī', strokes: 1, tip: '从左到右一横写平稳，略微右上斜' },
  { unit: 'cn_1a_u1', char: '日', pinyin: 'rì', strokes: 4, tip: '先外后内再封口，中间短横不靠右' },
  { unit: 'cn_1a_u1', char: '山', pinyin: 'shān', strokes: 3, tip: '先写中间竖，再写竖折，最后右竖' },
  { unit: 'cn_1a_u1', char: '水', pinyin: 'shuǐ', strokes: 4, tip: '先中间后两边：竖钩→横撇→撇→捺' },
  { unit: 'cn_1a_u1', char: '火', pinyin: 'huǒ', strokes: 4, tip: '点、撇、竖撇、捺，左右要对称' },

  { unit: 'cn_1a_u2', char: '妈', pinyin: 'mā', strokes: 6, tip: '左右结构左窄右宽，女字旁提不出头' },
  { unit: 'cn_1a_u2', char: '爸', pinyin: 'bà', strokes: 8, tip: '上下结构：上面父撇捺舒展，下面巴写端正' },
  { unit: 'cn_1a_u2', char: '马', pinyin: 'mǎ', strokes: 3, tip: '横折→竖折折钩→横，最后长横托住身' },
  { unit: 'cn_1a_u2', char: '你', pinyin: 'nǐ', strokes: 7, tip: '先左后右：单人旁挺立，右边小竖钩居中' },

  { unit: 'cn_1a_u3', char: '竹', pinyin: 'zhú', strokes: 6, tip: '左右相似要呼应，右边竖钩稍微长' },
  { unit: 'cn_1a_u3', char: '花', pinyin: 'huā', strokes: 7, tip: '先上后下：草字头扁平，下面化左窄右宽' },
  { unit: 'cn_1a_u3', char: '云', pinyin: 'yún', strokes: 4, tip: '上横短下横长，撇折加点稳稳站' },
  { unit: 'cn_1a_u3', char: '雨', pinyin: 'yǔ', strokes: 8, tip: '先横再框后中竖，四点雨滴左右匀' },

  { unit: 'cn_1a_u4', char: '鸟', pinyin: 'niǎo', strokes: 5, tip: '撇、横折钩、点、竖折折钩、横，别忘里面点' },
  { unit: 'cn_1a_u4', char: '风', pinyin: 'fēng', strokes: 4, tip: '先撇再横斜钩，最后里面撇和点' },
  { unit: 'cn_1a_u4', char: '虫', pinyin: 'chóng', strokes: 6, tip: '先写扁口，中竖贯通，再写提和点' },
  { unit: 'cn_1a_u4', char: '白', pinyin: 'bái', strokes: 5, tip: '先撇后竖，横折、短横、最后封底' },

  { unit: 'cn_1a_u5', char: '秋', pinyin: 'qiū', strokes: 9, tip: '禾木旁捺变点，右边火字要舒展' },
  { unit: 'cn_1a_u5', char: '叶', pinyin: 'yè', strokes: 5, tip: '口字旁靠上写小，十字横平竖直' },
  { unit: 'cn_1a_u5', char: '飞', pinyin: 'fēi', strokes: 3, tip: '横斜钩像翅膀飞扬，最后撇点' },
  { unit: 'cn_1a_u5', char: '四', pinyin: 'sì', strokes: 5, tip: '先外后内再封口，里面撇和竖弯' },

  { unit: 'cn_1a_u6', char: '明', pinyin: 'míng', strokes: 8, tip: '日字写小靠左上方，月字写高挑' },
  { unit: 'cn_1a_u6', char: '林', pinyin: 'lín', strokes: 8, tip: '左木捺变点让给右木，右木舒展' },
  { unit: 'cn_1a_u6', char: '书', pinyin: 'shū', strokes: 4, tip: '横折、横折钩、中竖直直贯穿、点右上' },
  { unit: 'cn_1a_u6', char: '早', pinyin: 'zǎo', strokes: 6, tip: '上面日字扁一些，下面十横长竖居中' },

  { unit: 'cn_1a_u7', char: '月', pinyin: 'yuè', strokes: 4, tip: '竖撇起笔正，两短横靠左不碰右竖' },
  { unit: 'cn_1a_u7', char: '左', pinyin: 'zuǒ', strokes: 5, tip: '横短撇长，下面工字居中稳' },
  { unit: 'cn_1a_u7', char: '右', pinyin: 'yòu', strokes: 5, tip: '横长撇短，下面口字略扁' },
  { unit: 'cn_1a_u7', char: '我', pinyin: 'wǒ', strokes: 7, tip: '斜钩弯度优美有力，最后别忘右上点' },

  { unit: 'cn_1a_u8', char: '比', pinyin: 'bǐ', strokes: 4, tip: '先左后右：横→竖提→撇→竖弯钩，右边舒展' },
  { unit: 'cn_1a_u8', char: '长', pinyin: 'cháng', strokes: 4, tip: '撇、横、竖提、捺，横画略上斜' },
  { unit: 'cn_1a_u8', char: '半', pinyin: 'bàn', strokes: 5, tip: '点撇呼应，下横长，悬针竖居中' },
  { unit: 'cn_1a_u8', char: '问', pinyin: 'wèn', strokes: 6, tip: '先写门字框（点、竖、横折钩），再写口' },

  // 1B
  { unit: 'cn_1b_u1', char: '春', pinyin: 'chūn', strokes: 9, tip: '三横间距匀，撇捺张开盖住下面的日' },
  { unit: 'cn_1b_u1', char: '青', pinyin: 'qīng', strokes: 8, tip: '三横中下横最长，竖画穿过，月字底稳稳站' },
  { unit: 'cn_1b_u1', char: '清', pinyin: 'qīng', strokes: 11, tip: '三点水呈弧形，右边青字紧靠左旁' },
  { unit: 'cn_1b_u1', char: '晴', pinyin: 'qíng', strokes: 12, tip: '日字旁写瘦高，右边青字横画对齐' },

  { unit: 'cn_1b_u2', char: '吃', pinyin: 'chī', strokes: 6, tip: '口字旁写小靠上，右边撇→横→横斜钩舒展' },
  { unit: 'cn_1b_u2', char: '江', pinyin: 'jiāng', strokes: 6, tip: '三点水左低右微高，工字下横拉长' },
  { unit: 'cn_1b_u2', char: '北', pinyin: 'běi', strokes: 5, tip: '先左（竖→横→提），再右（撇→竖弯钩）' },
  { unit: 'cn_1b_u2', char: '京', pinyin: 'jīng', strokes: 8, tip: '点横盖住扁口，下面小字居中对称' },

  { unit: 'cn_1b_u3', char: '他', pinyin: 'tā', strokes: 5, tip: '单人旁挺立，右边也字横折钩要倾斜' },
  { unit: 'cn_1b_u3', char: '河', pinyin: 'hé', strokes: 8, tip: '三点水写窄，可字长横平直，竖钩有力' },
  { unit: 'cn_1b_u3', char: '快', pinyin: 'kuài', strokes: 7, tip: '竖心旁先两点后竖，右边夬撇捺舒展' },
  { unit: 'cn_1b_u3', char: '乐', pinyin: 'lè', strokes: 5, tip: '撇、竖折、竖钩、左点、右点对称' },

  { unit: 'cn_1b_u4', char: '思', pinyin: 'sī', strokes: 9, tip: '上田写扁紧凑，下心卧钩弧度圆润' },
  { unit: 'cn_1b_u4', char: '光', pinyin: 'guāng', strokes: 6, tip: '先竖点撇后长横，下面撇竖弯钩' },
  { unit: 'cn_1b_u4', char: '床', pinyin: 'chuáng', strokes: 7, tip: '广字头长撇向左展，里面木字写端正' },
  { unit: 'cn_1b_u4', char: '米', pinyin: 'mǐ', strokes: 6, tip: '先点撇，再横竖，最后撇捺左右开' },

  { unit: 'cn_1b_u5', char: '古', pinyin: 'gǔ', strokes: 5, tip: '上横长而平，下口略扁居中' },
  { unit: 'cn_1b_u5', char: '运', pinyin: 'yùn', strokes: 7, tip: '先写里面的云，再写外面的走之底' },
  { unit: 'cn_1b_u5', char: '池', pinyin: 'chí', strokes: 6, tip: '三点水弧形排布，也字竖弯钩舒展' },
  { unit: 'cn_1b_u5', char: '拍', pinyin: 'pāi', strokes: 8, tip: '提手旁瘦长，右边白字居中' },

  { unit: 'cn_1b_u6', char: '采', pinyin: 'cǎi', strokes: 8, tip: '上爪字头紧凑，下木字撇捺舒展' },
  { unit: 'cn_1b_u6', char: '尖', pinyin: 'jiān', strokes: 6, tip: '上小要收敛，下大撇捺像伞撑开' },
  { unit: 'cn_1b_u6', char: '鱼', pinyin: 'yú', strokes: 8, tip: '上角、中田、底部一长横稳稳托' },
  { unit: 'cn_1b_u6', char: '美', pinyin: 'měi', strokes: 9, tip: '上面羊字不出头，下面大字横最长' },

  { unit: 'cn_1b_u7', char: '文', pinyin: 'wén', strokes: 4, tip: '点居中、横平稳、撇捺交叉在中心' },
  { unit: 'cn_1b_u7', char: '包', pinyin: 'bāo', strokes: 5, tip: '撇、横折钩包围，里面横折→横→竖弯钩舒展' },
  { unit: 'cn_1b_u7', char: '平', pinyin: 'píng', strokes: 5, tip: '先上短横，再点撇对称，下横最长，中竖直立' },
  { unit: 'cn_1b_u7', char: '坐', pinyin: 'zuò', strokes: 7, tip: '两人站在土上，最后长横托住整字' },

  { unit: 'cn_1b_u8', char: '七', pinyin: 'qī', strokes: 2, tip: '短横略向上斜，竖弯钩舒展圆润' },
  { unit: 'cn_1b_u8', char: '星', pinyin: 'xīng', strokes: 9, tip: '上日写扁，下生三横匀称底横最长' },
  { unit: 'cn_1b_u8', char: '干', pinyin: 'gān', strokes: 3, tip: '上横短下横长，悬针竖垂直居中' },
  { unit: 'cn_1b_u8', char: '家', pinyin: 'jiā', strokes: 10, tip: '宝盖头盖住豕，弯钩写在竖中线' },
];

// ==================== 数学固定图形/方位/购物题 ====================
const MATH_POSITIONS = [
  { unit: 'math_1a_u0', scene: '上', prompt: '小鸟飞在木棉树的哪一边？', ans: '上面', opts: ['上面', '下面', '左边', '里面'], hint: '抬头看高高飞着的小鸟，在“上面”', speak: '小鸟在木棉树的哪一边' },
  { unit: 'math_1a_u0', scene: '下', prompt: '小猫睡在书桌的哪一边？', ans: '下面', opts: ['下面', '上面', '前面', '右边'], hint: '在桌子底下的就是“下面”', speak: '小猫在书桌的哪一边' },
  { unit: 'math_1a_u0', scene: '左', prompt: '茶壶摆在蒸笼的哪一边？', ans: '左边', opts: ['左边', '右边', '上面', '下面'], hint: '伸出拿勺子的那只手认左右哦！', speak: '茶壶在蒸笼的哪一边' },
  { unit: 'math_1a_u0', scene: '右', prompt: '蛋挞摆在蒸笼的哪一边？', ans: '右边', opts: ['右边', '左边', '上面', '下面'], hint: '写字常用的右手边是“右边”', speak: '蛋挞在蒸笼的哪一边' },
  { unit: 'math_1a_u0', scene: '上', prompt: '木棉树在草坪的哪一边？', ans: '上面', opts: ['上面', '下面', '左边', '外面'], hint: '长在地面高处的是“上面”', speak: '木棉树在草坪的哪一边' },
  { unit: 'math_1a_u0', scene: '下', prompt: '拖鞋摆在床铺的哪一边？', ans: '下面', opts: ['下面', '上面', '后面', '右边'], hint: '低头看床底下是“下面”', speak: '拖鞋摆在床铺的哪一边' },
  { unit: 'math_1a_u0', scene: '左', prompt: '小红站在蒸笼的哪一边？（面向屏幕）', ans: '左边', opts: ['左边', '右边', '上面', '下面'], hint: '靠左手边的位置就是“左边”', speak: '在蒸笼的哪一边' },
  { unit: 'math_1a_u0', scene: '右', prompt: '叉烧包盘子摆在蒸笼的哪一边？', ans: '右边', opts: ['右边', '左边', '上面', '下面'], hint: '靠右手边的位置就是“右边”', speak: '叉烧包在蒸笼的哪一边' },
];

const MATH_SHAPES_3D = [
  { id: 'cube', name: '正方体', hint: '6 个面都是方方正正的正方形，像骰子', rollable: '平平的不能乱滚，搭积木最稳！' },
  { id: 'cuboid', name: '长方体', hint: '长长方方的，像牛奶盒和文具盒', rollable: '面是平平的长方形，可以稳稳叠放！' },
  { id: 'cylinder', name: '圆柱', hint: '上下两个圆圆平平的面，像水杯和易拉罐', rollable: '站着能叠高，躺下能滚来滚去！' },
  { id: 'sphere', name: '球', hint: '圆滚滚的往哪边都能滚，像皮球和西瓜', rollable: '没有平平的面，往任何方向都能滚！' },
];

const MATH_SHAPES_2D = [
  { id: 'rect', name: '长方形', hint: '四条直边，对边一样长，像课本封面', rollable: '对边相等，4 个直直的角！' },
  { id: 'square', name: '正方形', hint: '四条直边全都一样长，方方正正', rollable: '4 条边一样长，转一下也一样！' },
  { id: 'triangle', name: '三角形', hint: '有三条直边和三个尖尖的角', rollable: '3 条边 + 3 个角，结构最稳固！' },
  { id: 'circle', name: '圆', hint: '弯弯光滑的一圈，没有尖角', rollable: '没有直边没有尖角，滑溜溜！' },
  { id: 'para', name: '平行四边形', hint: '四条边斜斜的，对边平行一样长', rollable: '轻轻一推就斜斜的平行四边形！' },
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
  { name: '叉烧包', emoji: '🍞', price: 4 },
  { name: '菠萝包', emoji: '🥐', price: 5 },
  { name: '凤爪', emoji: '🍗', price: 11 },
  { name: '马蹄糕', emoji: '🟨', price: 3 },
];

// ==================== 英语题库（严格对齐广州出版社《英语口语》已核实 10 单元） ====================
const EN_UNIT_DATA = {
  en_1a_u1: {
    words: [
      { en: 'hello', zh: '你好', emoji: '👋' },
      { en: 'hi', zh: '嗨', emoji: '😊' },
      { en: 'goodbye', zh: '再见', emoji: '🙋' },
      { en: 'bye', zh: '拜拜', emoji: '👋' },
      { en: 'teacher', zh: '老师', emoji: '🧑‍🏫' },
      { en: 'name', zh: '名字', emoji: '🪪' },
      { en: 'morning', zh: '早上', emoji: '🌅' },
      { en: 'friend', zh: '朋友', emoji: '🤝' },
    ],
    phrases: [
      { sit: '早上走进校门见到老师，应该说？', en: 'Good morning!', ans: 'Good morning!', opts: ['Good morning!', 'Good night!', 'Goodbye!', 'Thank you!'], emoji: '🌅', hint: '早上问好用 Good morning!' },
      { sit: '你想告诉新朋友“我叫安迪”，可以说？', en: "Hello, I'm Andy.", ans: "Hello, I'm Andy.", opts: ["Hello, I'm Andy.", 'Good night!', 'I like green.', 'I can jump.'], emoji: '👋', hint: '自我介绍：Hello, I am...' },
      { sit: '放学回家跟同学挥手告别，应该说？', en: 'Goodbye!', ans: 'Goodbye!', opts: ['Goodbye!', 'Good morning!', 'Hello!', 'Sorry!'], emoji: '🎒', hint: '告别说 Goodbye / Bye-bye' },
    ],
    dialogues: [
      { prompt: '同学对你说 "Hello! What\'s your name?" 你该回答：', ans: "I'm Amy.", opts: ["I'm Amy.", 'Goodbye!', 'I want milk.', 'Five!'], emoji: '💬', hint: '问名字就回答 I\'m ...', speak: "Hello! What's your name? I'm Amy." },
      { prompt: '老师对你说 "Good morning, class!" 全班回应：', ans: 'Good morning, teacher!', opts: ['Good morning, teacher!', 'Good night!', 'I can swim!', 'Thank you!'], emoji: '🧑‍🏫', hint: '早上回礼说 Good morning, teacher!', speak: 'Good morning, teacher!' },
    ],
    trace: ['Aa', 'Bb', 'hi', 'bye', 'name', 'hello'],
  },
  en_1a_u2: {
    words: [
      { en: 'bag', zh: '书包', emoji: '🎒' },
      { en: 'book', zh: '书本', emoji: '📘' },
      { en: 'pen', zh: '钢笔', emoji: '🖊️' },
      { en: 'pencil', zh: '铅笔', emoji: '✏️' },
      { en: 'ruler', zh: '尺子', emoji: '📏' },
      { en: 'eraser', zh: '橡皮', emoji: '🧽' },
      { en: 'box', zh: '盒子', emoji: '📦' },
      { en: 'new', zh: '新的', emoji: '✨' },
    ],
    phrases: [
      { sit: '同学借给你一块橡皮，你要礼貌地说？', en: 'Thank you!', ans: 'Thank you!', opts: ['Thank you!', 'Goodbye!', 'Hello!', "I'm sorry."], emoji: '🙏', hint: '表达感谢说 Thank you!' },
      { sit: '你想说“我有一个新书包”，怎么表达？', en: 'I have a new bag.', ans: 'I have a new bag.', opts: ['I have a new bag.', 'I want a pet.', 'I can run.', 'It is green.'], emoji: '🎒', hint: '“我有……”用 I have...' },
    ],
    dialogues: [
      { prompt: '朋友问你 "Do you have a ruler?" 你有一把尺子，回答：', ans: 'Yes, I do.', opts: ['Yes, I do.', 'Good morning!', 'Red!', 'Goodbye!'], emoji: '📏', hint: 'Do you have...? 肯定回答 Yes, I do.', speak: 'Yes, I do.' },
      { prompt: '同桌说 "Here is your pencil!" 你礼貌地回：', ans: 'Thank you!', opts: ['Thank you!', 'I have a bag.', 'Good night!', 'Jump!'], emoji: '✏️', hint: '收到东西说 Thank you!', speak: 'Thank you!' },
    ],
    trace: ['Cc', 'Dd', 'bag', 'pen', 'book', 'new'],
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
    phrases: [
      { sit: '想让朋友“从 1 数到 10”，怎么说？', en: 'Count from one to ten!', ans: 'Count from one to ten!', opts: ['Count from one to ten!', 'I like blue.', 'I want cake.', 'Goodbye!'], emoji: '🔢', hint: 'count 是“数数”的意思', speak: 'Count from one to ten!' },
    ],
    dialogues: [
      { prompt: '老师问 "How many apples?" 盘子里有 5 个苹果：', ans: 'Five apples!', opts: ['Five apples!', 'Blue apples!', 'Good morning!', 'I can run!'], emoji: '🍎', hint: '5 的英语是 five', speak: 'Five apples!' },
      { prompt: '朋友问 "Two plus three is...?" 你回答：', ans: 'Five!', opts: ['Five!', 'Four!', 'Six!', 'Nine!'], emoji: '➕', hint: '2 + 3 = 5, five!', speak: 'Five!' },
    ],
    trace: ['one', 'two', 'six', 'ten', 'five', 'nine'],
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
    dialogues: [
      { prompt: '同学问 "What color do you like?" 你可以回答：', ans: 'I like blue.', opts: ['I like blue.', 'I am seven.', 'Good morning!', 'Under the bed.'], emoji: '🎨', hint: 'What color...? 用颜色句型回答！', speak: 'I like blue.' },
    ],
    trace: ['red', 'blue', 'pink', 'green', 'Ee', 'Ff'],
  },
  en_1a_u5: {
    words: [
      { en: 'scooter', zh: '滑板车', emoji: '🛴' },
      { en: 'ball', zh: '球', emoji: '⚽' },
      { en: 'car', zh: '小汽车', emoji: '🚗' },
      { en: 'doll', zh: '洋娃娃', emoji: '🪆' },
      { en: 'kite', zh: '风筝', emoji: '🪁' },
      { en: 'bike', zh: '自行车', emoji: '🚲' },
      { en: 'robot', zh: '机器人', emoji: '🤖' },
      { en: 'toy', zh: '玩具', emoji: '🧸' },
    ],
    phrases: [
      { sit: '给朋友展示“这是我的滑板车”怎么说？', en: "Here's my scooter.", ans: "Here's my scooter.", opts: ["Here's my scooter.", 'I want a pet.', 'Good morning!', 'Count to ten.'], emoji: '🛴', hint: '“这是我的……”用 Here is my...' },
    ],
    dialogues: [
      { prompt: '朋友赞美你的新小车 "Cool car!" 你回答：', ans: 'Thank you! Let\'s play!', opts: ["Thank you! Let's play!", 'Good night!', 'Six!', 'It is a dog.'], emoji: '🚗', hint: '礼貌致谢并邀请一起玩！', speak: "Thank you! Let's play!" },
    ],
    trace: ['car', 'ball', 'kite', 'bike', 'toy', 'Gg'],
  },
  en_1a_u6: {
    words: [
      { en: 'jump', zh: '跳', emoji: '🤸' },
      { en: 'run', zh: '跑', emoji: '🏃' },
      { en: 'swim', zh: '游泳', emoji: '🏊' },
      { en: 'fly', zh: '飞', emoji: '🕊️' },
      { en: 'sing', zh: '唱歌', emoji: '🎤' },
      { en: 'dance', zh: '跳舞', emoji: '💃' },
      { en: 'draw', zh: '画画', emoji: '🎨' },
      { en: 'read', zh: '读书', emoji: '📖' },
    ],
    phrases: [
      { sit: '自豪地说“我会跳！”，用哪句？', en: 'I can jump!', ans: 'I can jump!', opts: ['I can jump!', 'I like red.', 'Goodbye!', 'Thank you!'], emoji: '🦘', hint: '“我会……”用 I can...' },
    ],
    dialogues: [
      { prompt: '同学问 "Can you swim?" 你会游泳，回答：', ans: 'Yes, I can!', opts: ['Yes, I can!', 'Red!', 'Good night!', 'On the desk.'], emoji: '🏊', hint: 'Can you...? 肯定回答 Yes, I can!', speak: 'Yes, I can!' },
    ],
    trace: ['run', 'fly', 'jump', 'sing', 'read', 'Hh'],
  },
  en_1b_u1: {
    words: [
      { en: 'grandpa', zh: '（外）祖父', emoji: '👴' },
      { en: 'grandma', zh: '（外）祖母', emoji: '👵' },
      { en: 'father', zh: '父亲', emoji: '👨' },
      { en: 'mother', zh: '母亲', emoji: '👩' },
      { en: 'brother', zh: '兄；弟', emoji: '👦' },
      { en: 'sister', zh: '姐；妹', emoji: '👧' },
      { en: 'baby', zh: '婴孩；宝贝', emoji: '👶' },
      { en: 'tall', zh: '高的', emoji: '🦒' },
      { en: 'short', zh: '矮的', emoji: '🐤' },
      { en: 'big', zh: '大的', emoji: '🐘' },
      { en: 'small', zh: '小的', emoji: '🐜' },
    ],
    phrases: [
      { sit: '指着全家福介绍“这是我爷爷”，用哪句？', en: 'This is my grandpa.', ans: 'This is my grandpa.', opts: ['This is my grandpa.', 'I can jump!', 'Under the bed.', 'Thank you!'], emoji: '👴', hint: 'This is my ... 介绍“这是我的……”' },
      { sit: '想说“我爸爸很高”，用哪句？', en: 'My father is tall.', ans: 'My father is tall.', opts: ['My father is tall.', 'My father is small.', 'I love my school.', 'Here I am!'], emoji: '👨', hint: '高的用 tall，它的反义词是矮的 short' },
      { sit: '向家人表达“我爱我家！”，说哪句？', en: 'I love my family!', ans: 'I love my family!', opts: ['I love my family!', 'Come to my house!', 'Good night!', 'I want a dog.'], emoji: '💖', hint: 'Unit 1 标题句：I love my family!' },
    ],
    dialogues: [
      { prompt: '手指家庭歌里问 "Where are you?" 你就在跟前，回答：', ans: 'Here I am!', opts: ['Here I am!', "I'm six.", 'Goodbye!', 'Yes, I can.'], emoji: '🙋', hint: '问“你在哪里”，答 Here I am!（我在这儿）', speak: 'Where are you? Here I am!' },
      { prompt: '朋友看照片问 "Who\'s this?" 那是你的妈妈：', ans: 'My mother.', opts: ['My mother.', 'Here I am.', 'Seven!', 'Under the chair.'], emoji: '👩', hint: 'Who\'s this? 问“这是谁”，答 My + 家人', speak: "Who's this? My mother." },
      { prompt: '第一次见到同学的家长，课本教的礼貌问候是：', ans: 'How do you do?', opts: ['How do you do?', 'Good night!', 'Count to ten!', 'I want milk.'], emoji: '🤝', hint: '正式初见的问候语：How do you do?' },
    ],
    trace: ['tall', 'big', 'small', 'mother', 'father', 'baby'],
  },
  en_1b_u2: {
    words: [
      { en: 'house', zh: '房子', emoji: '🏠' },
      { en: 'bedroom', zh: '卧室', emoji: '🛏️' },
      { en: 'kitchen', zh: '厨房', emoji: '🍳' },
      { en: 'living room', zh: '客厅', emoji: '🛋️' },
      { en: 'washroom', zh: '洗手间', emoji: '🚿' },
      { en: 'sleep', zh: '睡觉', emoji: '😴' },
      { en: 'eat', zh: '吃', emoji: '🍚' },
      { en: 'cook', zh: '做饭', emoji: '🍲' },
      { en: 'play', zh: '玩', emoji: '🧸' },
      { en: 'wash', zh: '洗', emoji: '🧼' },
      { en: 'watch TV', zh: '看电视', emoji: '📺' },
    ],
    phrases: [
      { sit: '邀请朋友来你家玩，用哪句？', en: 'Come to my house!', ans: 'Come to my house!', opts: ['Come to my house!', 'Good night!', 'Count to ten!', 'I can fly.'], emoji: '🏡', hint: 'come to ... 是“来……”的邀请句', speak: 'Come to my house!' },
      { sit: '课本里招呼朋友“到我家来喝点茶吧”，怎么说？', en: 'Come to my house and have some tea!', ans: 'Come to my house and have some tea!', opts: ['Come to my house and have some tea!', 'This is my family.', 'Let\'s wash the dog!', 'Where is grandpa?'], emoji: '🍵', hint: '用 and 把两件事连起来：来我家 + 喝茶' },
      { sit: '想提议“我们一起做饭吧！”，用哪句？', en: "Let's cook!", ans: "Let's cook!", opts: ["Let's cook!", "It's a kitchen.", 'I can swim!', 'Sleep, please!'], emoji: '🍲', hint: "Let's + 动作原形，表示“我们一起……吧”" },
      { sit: '儿歌里唱“我在卧室睡觉”，用哪句？', en: 'I sleep in the bedroom.', ans: 'I sleep in the bedroom.', opts: ['I sleep in the bedroom.', 'I eat in the washroom.', "Let's play outside!", 'This is my bedroom.'], emoji: '😴', hint: 'bedroom 卧室是用来 sleep 睡觉的' },
    ],
    dialogues: [
      { prompt: '捉迷藏时问 "Where is Sammy?" 他其实藏在卧室：', ans: 'He is in the bedroom.', opts: ['He is in the bedroom.', 'He is tall.', 'I love my family.', 'Thank you!'], emoji: '🙈', hint: '在某个房间里用 in the + 房间名', speak: 'Where is Sammy? He is in the bedroom.' },
      { prompt: '你想邀请朋友一起看电视，说：', ans: "Let's watch TV!", opts: ["Let's watch TV!", 'Come in, grandpa!', 'Big and small!', 'Yes, I do.'], emoji: '📺', hint: '建议一起做某事：Let\'s + 动作', speak: "Let's watch TV!" },
    ],
    trace: ['house', 'sleep', 'cook', 'eat', 'play', 'wash'],
  },
  en_1b_u3: {
    words: [
      { en: 'room', zh: '房间', emoji: '🏠' },
      { en: 'bed', zh: '床', emoji: '🛏️' },
      { en: 'desk', zh: '书桌', emoji: '🪑' },
      { en: 'chair', zh: '椅子', emoji: '💺' },
      { en: 'door', zh: '门', emoji: '🚪' },
      { en: 'floor', zh: '地板', emoji: '🪵' },
      { en: 'box', zh: '盒子', emoji: '📦' },
      { en: 'lamp', zh: '台灯', emoji: '💡' },
    ],
    prepositions: [
      { prep: 'in', zh: '在……里面', prompt: 'Look! The cat is ___ the box.', scene: 'in', hint: 'in 表示在箱子里面' },
      { prep: 'on', zh: '在……上面', prompt: 'Look! The book is ___ the desk.', scene: 'on', hint: 'on 表示紧挨着放在上面' },
      { prep: 'under', zh: '在……下面', prompt: 'Look! The ball is ___ the desk.', scene: 'under', hint: 'under 表示在桌子下面' },
      { prep: 'behind', zh: '在……后面', prompt: 'Look! The bag is ___ the chair.', scene: 'behind', hint: 'behind 表示躲在后面' },
    ],
    phrases: [
      { sit: '带朋友参观房间说“这是我的房间”，怎么说？', en: 'This is my room.', ans: 'This is my room.', opts: ['This is my room.', 'I want a pet.', 'Good night!', 'Count to ten!'], emoji: '🏠', hint: 'This is my ... 这是我的……', speak: 'This is my room.' },
    ],
    dialogues: [
      { prompt: '妈妈问 "Where is the ball?" 球在桌子下面：', ans: 'It is under the desk.', opts: ['It is under the desk.', 'It is red.', 'I like milk.', 'Goodbye!'], emoji: '⚽', hint: '在……下面用 under', speak: 'It is under the desk.' },
    ],
    trace: ['bed', 'desk', 'door', 'room', 'in', 'on'],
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
    dialogues: [
      { prompt: '老师问 "What do you see?" 你看到一只绿青蛙：', ans: 'I see a green frog.', opts: ['I see a green frog.', 'Yes, I do.', 'Good morning!', 'I have a pen.'], emoji: '🐸', hint: '回答 I see a ...', speak: 'I see a green frog.' },
    ],
    trace: ['frog', 'duck', 'big', 'fast', 'slow', 'Mm'],
  },
  en_1b_u5: {
    words: [
      { en: 'pet', zh: '宠物', emoji: '🐾' },
      { en: 'cat', zh: '小猫', emoji: '🐱' },
      { en: 'dog', zh: '小狗', emoji: '🐶' },
      { en: 'bird', zh: '小鸟', emoji: '🐦' },
      { en: 'fish', zh: '小鱼', emoji: '🐟' },
      { en: 'rabbit', zh: '兔子', emoji: '🐰' },
      { en: 'cute', zh: '可爱的', emoji: '🥰' },
      { en: 'puppy', zh: '小狗仔', emoji: '🐕' },
    ],
    phrases: [
      { sit: '对妈妈说“我想要一只宠物”，用哪句？', en: 'I want a pet.', ans: 'I want a pet.', opts: ['I want a pet.', 'I can fly.', 'Good night!', "Here's my pen."], emoji: '🐶', hint: '“我想要……”用 I want...' },
    ],
    dialogues: [
      { prompt: '店员问 "What pet do you want?" 你想要一只小猫：', ans: 'I want a cat.', opts: ['I want a cat.', 'I am six.', 'On the bed.', 'Goodbye!'], emoji: '🐱', hint: 'I want a cat.', speak: 'I want a cat.' },
    ],
    trace: ['pet', 'cat', 'dog', 'fish', 'bird', 'Pp'],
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
      { en: 'water', zh: '水', emoji: '💧' },
    ],
    phrases: [
      { sit: '去点心店想说“我想要一个冰淇淋！”，用哪句？', en: 'I want an ice-cream!', ans: 'I want an ice-cream!', opts: ['I want an ice-cream!', 'I see a turtle.', 'Under the desk.', 'Goodbye!'], emoji: '🍦', hint: 'ice-cream 元音开头，前面用 an' },
    ],
    dialogues: [
      { prompt: '服务员问 "Can I help you?" 你想礼貌地点牛奶：', ans: 'Milk, please.', opts: ['Milk, please.', 'I see a frog.', 'Under the chair.', 'Goodbye!'], emoji: '🥛', hint: '点餐记得加礼貌词 please!', speak: 'Milk, please.' },
    ],
    trace: ['milk', 'cake', 'apple', 'juice', 'Ss', 'Tt'],
  },
};

// ==================== 三阶教学蓝图：① 学原理 → ② 学方法 → ③ 闯关练 ====================
const LESSON_BLUEPRINTS = {
  // 语文 1A
  cn_1a_u1: {
    principle: { title: '汉字来自画画（象形原理）', visual: 'cn_picto', summary: '古人把太阳、月亮、大山、火焰画下来，慢慢变成了今天的「日 月 山 火」！认识字形就像解码宇宙图形！', speak: '古人把太阳、月亮、大山画成图画，慢慢变成了今天的汉字，记住形状就牢牢记住字！' },
    method: { rule: '看图联想 + 先横后竖写端正', steps: ['① 看字形联想实物（日像圆太阳、山像三座峰）', '② 找反义词配对记（天对地、上对下）', '③ 田字格里先横后竖、先撇后捺写居中！'], speak: '看图联想记字形，反义配对记得快，田字格先横后竖写端正！' },
  },
  cn_1a_u2: {
    principle: { title: '声母 + 韵母 = 音节聚变！', visual: 'cn_blend_demo', summary: '汉语拼音就像两颗能量球：左边的声母负责起音，右边的韵母负责响亮发声并戴上声调帽子，撞在一起就变成完整汉字读音！', speak: '声母能量球轻短起音，韵母能量球响亮发声，两球相撞就合成一个汉字音节！' },
    method: { rule: '前音轻短后音重，两音相连猛一碰', steps: ['① 认准声母：b 右下半圆，d 左下半圆', '② 标调找老大：有 a 不放过，没 a 找 o e', '③ 碰撞拼读：b + ā 快速连成 bā（八）！'], speak: '前音轻短后音重，两音相连猛一碰！有a不放过，没a找oe！' },
  },
  cn_1a_u3: {
    principle: { title: '平舌与翘舌 · 舌尖雷达定位', visual: 'cn_blend_demo', summary: 'z c s 舌尖平平抵住牙齿；zh ch sh r 舌尖高高翘起来！还有 j q x 遇上小 ü 会触发「脱帽去两点」规则。', speak: '平舌音舌尖平平，翘舌音舌尖翘起！j q x 见到小 ü 会自动去掉两点。' },
    method: { rule: 'j q x 真淘气，见 ü 去掉两点', steps: ['① 摸摸舌尖：加 h 的 zh ch sh 必须翘舌', '② 遇到 j q x + ü：去掉两点写成 ju qu xu', '③ 三拼音节（guā / huā）：声轻、介快、韵母响！'], speak: '加h要翘舌，j q x见ü去掉两点，三拼音节声轻介快韵母响！' },
  },
  cn_1a_u4: {
    principle: { title: '复韵母与前后鼻音共鸣腔', visual: 'cn_blend_demo', summary: '复韵母是两个单韵母滑行变音；前鼻音（-n）气流靠前，后鼻音（-ng）舌根后缩像共鸣音箱一样洪亮！', speak: '前鼻音结尾是n气流靠前，后鼻音结尾是ng声音更洪亮！' },
    method: { rule: 'i u 并列标在后，末尾 ng 是后鼻音', steps: ['① 看末尾：多一个 g（ang eng ing ong）就是后鼻音', '② 标调口诀：i u 并列标在后（qiū 标 u，shuǐ 标 i）', '③ 整体认读音节 ye yue yun 直接整读不拆开！'], speak: 'i u并列标在后，多一个g是后鼻音，整体认读直接读！' },
  },
  cn_1a_u5: {
    principle: { title: '把四季画面读进脑海', visual: 'cn_story', summary: '课文里的景物都有专属特征：秋天谷穗弯弯、江南莲叶田田、雪地里小动物的脚印像一幅幅画！', speak: '读课文要在脑海里画电影：小鸡脚印像竹叶，小鸭像枫叶，小马像月牙！' },
    method: { rule: '抓特征 + 顺口背诵', steps: ['① 抓关键词：小鸡竹叶 / 小鸭枫叶 / 小马月牙', '② 联系生活：冬天青蛙要冬眠睡觉', '③ 大声朗读并注意“一”字和量词搭配！'], speak: '抓关键词记脚印，联系生活懂冬眠！' },
  },
  cn_1a_u6: {
    principle: { title: '会意字：两个汉字能量合体！', visual: 'cn_combo', summary: '太阳「日」和月亮「月」合体变成「明」；三个人合体变成「众」；两棵树是「林」，三棵树是「森」！', speak: '会意字就像拼积木，日加月是明，人加人是众，两个木是林！' },
    method: { rule: '拆部件猜意思 + 对仗记对韵歌', steps: ['① 看字猜义：小大尖、小土尘、田力男', '② 对韵配对：云对雨、雪对风、柳绿对桃红', '③ 选对量词：一本书、一把尺、一支笔！'], speak: '拆开汉字猜意思，对韵歌按类别成对记！' },
  },
  cn_1a_u7: {
    principle: { title: '比喻和方位让句子更生动', visual: 'cn_story', summary: '弯弯的月儿像小船，黑黑的影子像小黑狗！方位词（前后左右）帮助我们在空间里精准定位。', speak: '比喻句把月亮比作小船，影子比作小黑狗，方位词帮我们认清前后左右！' },
    method: { rule: '找“像”字 + 反义词配对', steps: ['① 抓比喻：弯弯的月儿 → 小小的船', '② 记反义：前↔后、左↔右', '③ 叠词加画面：蓝蓝的天、白白的云、闪闪的星！'], speak: '找像字记比喻，前后左右成对记！' },
  },
  cn_1a_u8: {
    principle: { title: '观察特点 + 多音字开关', visual: 'cn_story', summary: '不同动物的尾巴各有用处；像「数、长」这样的多音字会根据意思切换不同读音！', speak: '观察动物特点记比尾巴，多音字会根据意思换读音！' },
    method: { rule: '看动作定读音 + 动脑想原理', steps: ['① 尾巴口诀：猴长兔短松鼠伞，公鸡弯鸭子扁', '② 乌鸦喝水：石头沉底把水顶上来', '③ 多音字：数不清 shǔ，长大 zhǎng！'], speak: '猴长兔短松鼠伞，石头沉底水升高，看意思选多音字！' },
  },

  // 语文 1B
  cn_1b_u1: {
    principle: { title: '形声字能量密码：偏旁表义！', visual: 'cn_qing', summary: '「青」字族超级神通：偏旁像装备徽章，决定汉字的含义！氵水=清、日太阳=晴、讠说话=请、忄心情=情、目眼睛=睛！', speak: '青字族超好玩！三点水是清澈的清，日字旁是晴天的晴，言字旁是请问的请！' },
    method: { rule: '看偏旁辨意思，读音大多像“青”', steps: ['① 有水清清（氵）· 有日晴朗（日）', '② 有言请坐（讠）· 有心好心情（忄）', '③ 猜字谜拆开拼：禾+火=秋，弓+长=张！'], speak: '有水清，有日晴，有言请，有心好心情！' },
  },
  cn_1b_u2: {
    principle: { title: '懂感恩 · 读懂词语搭配', visual: 'cn_story', summary: '「吃水不忘挖井人」教会我们珍惜帮助；不同的事物搭配专属的量词（一口井、一条路、一朵花）。', speak: '吃水不忘挖井人教会我们感恩，搭配量词要看东西的形状！' },
    method: { rule: '看形状选量词 + 抓特征形容词', steps: ['① 井口圆用“口”，路长长用“条”，雪莲用“朵”', '② 记搭配：雄伟的天安门、洁白的雪山', '③ 反义词记牢：早 ↔ 晚！'], speak: '一口井，一条路，一朵雪莲记住形状选量词！' },
  },
  cn_1b_u3: {
    principle: { title: '互帮互助 + 多音字「乐」', visual: 'cn_story', summary: '小公鸡会捉虫，小鸭子会游泳，各有本领互相帮！汉字「乐」在开心时读 lè，在音乐时读 yuè。', speak: '每个人都有自己的长处，多音字乐在快乐读lè，在音乐读yuè！' },
    method: { rule: '分清角色本领 + 反义词记忆', steps: ['① 公鸡尖嘴捉虫，鸭子扁蹼游泳', '② 反义配对：孤单 ↔ 热闹，开 ↔ 关', '③ 多音辨析：快乐 lè / 音乐 yuè！'], speak: '公鸡捉虫鸭子游泳，孤单对热闹，快乐lè音乐yuè！' },
  },
  cn_1b_u4: {
    principle: { title: '古诗画面感 + 传统节日文化', visual: 'cn_story', summary: '《静夜思》里李白抬头看明月、低头想家乡；端午节吃着箬竹叶包的红枣粽，纪念爱国诗人屈原！', speak: '静夜思用月光写出思乡情，端午粽用竹叶包裹清香文化！' },
    method: { rule: '读节奏记古诗 + 反义动作配对', steps: ['① 节奏：床前/明月光，疑是/地上霜', '② 动作反义：举头 ↔ 低头，远 ↔ 近，黑 ↔ 白', '③ 记住诗人：李白《静夜思》！'], speak: '读准节奏背古诗，举头对低头，远对近！' },
  },
  cn_1b_u5: {
    principle: { title: '偏旁家族大集合（虫/扌/足）', visual: 'cn_qing', summary: '虫字旁大多是小虫（蜻蝶蚂蚁）；提手旁是手的动作（打拍拔）；足字旁是脚的运动（跑跳踢）！', speak: '虫字旁找小虫，提手旁用小手，足字旁用小脚！' },
    method: { rule: '按部首归类 + 对偶记《古对今》', steps: ['① 虫字旁=昆虫 · 扌=手做 · 足=脚踢', '② 对对子：圆对方、严寒对酷暑、朝霞对夕阳', '③ 三字经：人之初，性本善，玉不琢，不成器！'], speak: '按偏旁分家，圆对方，严寒对酷暑！' },
  },
  cn_1b_u6: {
    principle: { title: '夏天的自然信号雷达', visual: 'cn_story', summary: '大自然会提前发“天气预报”：要下雨时空气潮湿，燕子低飞捉虫、小鱼浮到水面透气！', speak: '大自然会发天气信号：要下雨了燕子低飞、小鱼浮水面透气！' },
    method: { rule: '角色扮演记课文 + 古诗配画面', steps: ['① 荷叶圆圆：水珠摇篮、蜻蜓停机坪、青蛙歌台', '② 池上采白莲，小池蜻蜓立上头', '③ 下雨信号：燕子低飞、小鱼透气！'], speak: '水珠摇篮蜻蜓停机坪青蛙歌台，记住下雨三个信号！' },
  },
  cn_1b_u7: {
    principle: { title: '好习惯与时间管理', visual: 'cn_story', summary: '收好文具不丢三落四；一分钟虽然短，连锁反应却会迟到 20 分钟；做事像小猴子那样三心二意就会空手回家！', speak: '珍惜每一分钟，发通知说清时间地点，做事要专一有始有终！' },
    method: { rule: '记清楚要素 + 选对文具量词', steps: ['① 通知必写：时间（几点钟）、地点、事情', '② 小猴子教训：专心做好一件事！', '③ 文具量词：一支笔、一块橡皮、一个西瓜！'], speak: '通知写清几点钟，做事专一不半途而废！' },
  },
  cn_1b_u8: {
    principle: { title: '动物各自的小神通', visual: 'cn_story', summary: '燕子捉空中虫、啄木鸟治树干、青蛙守田地、七星瓢虫治蚜虫！遇到“咕咚”声要先亲自看清楚！', speak: '每种小动物都有专属本领，遇到事情要亲自看一看再判断！' },
    method: { rule: '本领配对表 + 冷静验证', steps: ['① 捉虫医生：燕子空中 / 啄木鸟树干 / 青蛙田里 / 瓢虫蚜虫', '② 尾巴用处：小鱼拨水 / 老牛赶蝇子', '③ 遇事不慌：咕咚只是木瓜掉水里！'], speak: '记住四位小医生和尾巴的本领，遇事亲自看清楚！' },
  },

  // 数学 1A
  math_1a_u0: {
    principle: { title: '空间雷达坐标系（上下左右）', visual: 'math_pos', summary: '以参照物为中心，上下看高低，左右靠常用手（右手拿笔在右，左手扶本在左），方向瞬间清晰！', speak: '空间方向有规律：抬头是上，低头是下，写字手是右，另一只手是左！' },
    method: { rule: '先找参照物，再判上下左右', steps: ['① 看清问的是“谁在谁的哪边”', '② 伸出双手核对左右（写字手=右）', '③ 结合生活场景反复验证！'], speak: '先找参照物，再用右手认右、左手认左！' },
  },
  math_1a_u1: {
    principle: { title: '分与合：能量总数守恒！', visual: 'bonds', summary: '把 5 个点心拆成左盘和右盘，不管怎么滑来滑去，合起来总数永远是 5！加法是合，减法是分！', speak: '总数不变！把东西分成两份叫分，把两份并到一起叫合，分与合就是加减法的秘密！' },
    method: { rule: '看见总和想拆分，划掉剩下就是差', steps: ['① 求“合起来”：两盘点心加一起', '② 求“分成几和几”：总数减去已知那一份', '③ 用青蛙跳数轴：加向右跳，减向左跳！'], speak: '合起来用加法，分出去用减法，加向右跳减向左跳！' },
  },
  math_1a_u2: {
    principle: { title: '十格能量盘 & 鳄鱼比大小', visual: 'tenframe', summary: '十格盘把散乱的数排成 2 排 × 5 列，一眼就能看出满十差几个！鳄鱼嘴巴永远张向更大的一边！', speak: '十格盘排整齐一眼就能数清，鳄鱼大嘴永远朝向更大的数字！' },
    method: { rule: '大口朝大数，接着往后数', steps: ['① 加法：记住大数，再向右接着跳几下', '② 减法：从总数里划掉，数剩下来的', '③ 比大小：大嘴朝大数，相等画等于号！'], speak: '大口朝大数，加法往右跳，减法往左跳！' },
  },
  math_1a_u3: {
    principle: { title: '面平稳立，曲面滚动！', visual: 'shape_3d', summary: '立体图形有长宽高，平平的面能稳稳叠高（正方体/长方体）；圆圆光滑的面能滚动（圆柱躺着滚，球随便滚）！', speak: '立体图形分两派：面平的稳稳叠高，面圆的可以滚动！' },
    method: { rule: '摸面 + 看滚 + 找生活原型', steps: ['① 6个面一样方 → 正方体（骰子）', '② 长长方方 → 长方体（牛奶盒）', '③ 上下两圆面 → 圆柱 · 圆滚滚 → 球！'], speak: '正方体面一样方，长方体长长方方，圆柱能立能滚，球到处滚！' },
  },
  math_1a_u4: {
    principle: { title: '满十捆一束 · 数位计数器', visual: 'abacus', summary: '个位最多住 9 颗珠子，满 10 颗就合体搬家变成十位上的 1 颗！十位 1 颗顶个位 10 颗！', speak: '个位满十就要进位到十位，十位上一颗珠子代表十！' },
    method: { rule: '先看十位再看个位', steps: ['① 十位写几就有几个十（比如 1 个十写 1）', '② 个位写几就有几个一（比如 5 个一写 5）', '③ 合起来读作十几，比如 15！'], speak: '十位写几个十，个位写几个一，合起来读准十几！' },
  },
  math_1a_u5: {
    principle: { title: '黄金凑十能量核心！', visual: 'make10', summary: '人类有 10 根手指，计算 10 加几最快！把 9+5 变成「10+4」，先充爆 10 格能量核心，答案秒出来！', speak: '先凑满十最神速！把小数拆出一部分补满十格能量核心，再用十加剩下的！' },
    method: { rule: '看大数，分小数，凑成十，加剩数', steps: ['① 9 差 1，8 差 2，7 差 3，6 差 4', '② 从小数里飞出那几颗填满 10 格蒸笼', '③ 10 加上右边剩下的数，瞬间击破！'], speak: '看大数，分小数，凑成十，加剩数！' },
  },

  // 数学 1B
  math_1b_u1: {
    principle: { title: '边和角定义平面图形', visual: 'shape_2d', summary: '平面图形就像从立体图形身上“印”下来的脚印，看清直边数量、长度关系和尖角就能秒辨认！', speak: '数一数有几条直边、几个角，长短一样吗，就能一眼认出平面图形！' },
    method: { rule: '数边数角看长短', steps: ['① 3 条直边 → 三角形 · 圆溜溜没角 → 圆', '② 4 边全等 → 正方形 · 对边等长 → 长方形', '③ 对边斜着平行 → 平行四边形！'], speak: '三条边三角形，四边全等正方形，对边等长长方形！' },
  },
  math_1b_u2: {
    principle: { title: '破十法：拆开 10 笼再拿走！', visual: 'break10', summary: '个位不够减时，打开那整笼「10」，直接从 10 里弹走要减的数，再把剩下的和零头合体！', speak: '个位不够减别慌张，打开整笼十，先用十减去减数，再加回原来的零头！' },
    method: { rule: '先用 10 减，再加零头', steps: ['① 把十几拆成 10 和几（例如 14 = 10 + 4）', '② 先算 10 - 减数（例如 10 - 8 = 2）', '③ 再加上零头（2 + 4 = 6）！'], speak: '拆成十和几，先用十减，再加零头！' },
  },
  math_1b_u3: {
    principle: { title: '两位数的能量层级（十位为王）', visual: 'abacus', summary: '1 颗十位珠子等于 10 颗个位珠子，所以比较两位数大小，十位数字谁大，整个数就更大！', speak: '十位比个位力量大十倍，所以两位数比大小先看十位！' },
    method: { rule: '先比十位，再比个位', steps: ['① 十位不同，十位大的数直接获胜！', '② 十位相同，再比个位谁更大', '③ 写数时：几个十放左边，几个一放右边！'], speak: '先比十位，十位一样再比个位！' },
  },
  math_1b_u4: {
    principle: { title: '同数位能量才相加减！', visual: 'frog_line', summary: '整十数加整十数，就像几捆 10 加几捆 10；两位数加一位数，先算个位，满十就向十位进 1！', speak: '十位找十位算，个位找个位算，满十进一不忘记！' },
    method: { rule: '个位配个位，十位配十位', steps: ['① 整十 ± 整十：把前面的十位数字直接加减', '② 两位数 ± 一位数：先在个位上算', '③ 记得检查个位有没有满 10 进位！'], speak: '十位对十位，个位对个位，满十就进一！' },
  },
  math_1b_u5: {
    principle: { title: '竖式激光对齐系统', visual: 'abacus', summary: '笔算两位数必须让相同数位像士兵一样竖直对齐：个位对个位，十位对十位，从右边个位开始算！', speak: '笔算要竖直对齐：个位对个位，十位对十位，永远从个位算起！' },
    method: { rule: '数位对齐，从个位算起', steps: ['① 上下数位激光对齐不歪斜', '② 先算右边个位，满十往十位标个小“1”', '③ 再算左边十位（别忘了进来的 1）！'], speak: '相同数位对齐，从个位算起，满十进一标小一！' },
  },
  math_1b_u6: {
    principle: { title: '买卖交换守恒（付的 = 价 + 找）', visual: 'shop', summary: '付给老板的钱被分成两份：一份买下点心的价格，剩下的就是老板找回你的零钱！', speak: '付的钱等于商品价格加上找回的钱，找零就是用付的减去价格！' },
    method: { rule: '找零用减法，买两样用加法', steps: ['① 看清题目是“找回多少钱”还是“一共多少钱”', '② 找零 = 付的钱 − 点心价格', '③ 买两样 = 第一样价格 + 第二样价格！'], speak: '算找零用付的减价格，算一共用两样加起来！' },
  },
  math_extra_clock: {
    principle: { title: '短时针 vs 长分针的双指针节奏', visual: 'clock', summary: '短胖的红针是时针（指几就是几时），瘦长的蓝针是分针（指 12 是整点，指 6 是半点）！', speak: '短的是时针管几点，长的是分针管几分，指12整点，指6半点！' },
    method: { rule: '先看长分针，再看短时针', steps: ['① 长针指 12 → 整点，短针指几就是几时', '② 长针指 6 → 半点，短针刚过几就是几时半', '③ 过 1 小时，时针顺时针往前走 1 大格！'], speak: '长针12整点，长针6半点，短针看清楚！' },
  },

  // 英语 1A & 1B
  en_1a_u1: {
    principle: { title: '声音与四线三格的秘密', visual: 'en_fourline', summary: '英语每个字母住在「四线三格」里：有住在顶楼上格的（b d h），有住中间的（a c e），还有尾巴伸到地下室的（g p y）！', speak: 'Hello! 英语字母住在四线三格里，打招呼先开口就能交到好朋友！' },
    method: { rule: '听原音 → 跟读模仿 → 写稳基线', steps: ['① 早上用 Good morning!，介绍说 Hello, I\'m...', '② 听范读，大声模仿重音和语调', '③ 在四线三格里稳稳写落在第 3 条红基线上！'], speak: '早上说Good morning，介绍自己说I am，写字母稳稳落在第三条红线上！' },
  },
  en_1a_u2: {
    principle: { title: '用 “I have...” 亮出你的文具装备', visual: 'en_fourline', summary: '拥有什么东西就启动句型「I have a ...」，单数名词前面记得配个小跟班 a 或 an！', speak: '表达我有某样东西，用 I have a 加单词！' },
    method: { rule: '听音辨首字母 + 礼貌致谢', steps: ['① 记住文具首字母：b-bag / p-pen / r-ruler', '② 收到东西立刻说 Thank you!', '③ 练习拼写缺字母单词并跟读！'], speak: '记住文具首字母，借用东西记得说Thank you！' },
  },
  en_1a_u3: {
    principle: { title: '英语数字 1–10 节拍记忆', visual: 'en_fourline', summary: 'one 到 ten 就像火箭倒数口令，把声音节奏和数字数量一一绑定，反应速度超快！', speak: 'One, two, three, four, five, six, seven, eight, nine, ten! 像发射火箭一样数起来！' },
    method: { rule: '两两拍手节奏法', steps: ['① 分组记：1-3 (one two three)，4-6 (four five six)', '② 注意易混音：five(5) vs four(4)，six(6) vs seven(7)', '③ 听音抢答，开口大声报数！'], speak: '分组拍手数数字，区分four和five，大声报数！' },
  },
  en_1a_u4: {
    principle: { title: '颜色词汇 = 世界光谱标签', visual: 'en_fourline', summary: '不用靠颜色剧透，直接用耳朵记住 red / blue / green / yellow 的声音，表达喜好就用「I like...」！', speak: '闭上眼听发音就能认出颜色！说我喜欢用 I like！' },
    method: { rule: '听音辨色 + 缺字母拼词', steps: ['① 多点小喇叭强化耳朵记忆，不偷看色块', '② 表达最爱：I like green / blue / red!', '③ 写下 short words 巩固拼写！'], speak: '用耳朵听颜色，用I like说喜好！' },
  },
  en_1a_u5: {
    principle: { title: '分享句型 “Here\'s my...”', visual: 'en_fourline', summary: '向小伙伴炫耀或递出心爱玩具时，用「Here\'s my ...」（这是我的……），大方又地道！', speak: '给朋友看你的玩具时，说 Here is my scooter!' },
    method: { rule: '动作 + 单词绑定记忆', steps: ['① 听音联系画面：scooter 滑板车，kite 风筝', '② 练习对话：收到赞美说 Thank you! Let\'s play!', '③ 在四线三格写整齐 car / ball / bike！'], speak: '边做动作边记玩具词，收到赞美说Thank you！' },
  },
  en_1a_u6: {
    principle: { title: '能力核心句型 “I can...”', visual: 'en_fourline', summary: 'can 像超级英雄的能力开关，后面直接接动词原形（jump / run / swim / fly）就能表达“我会……”！', speak: 'I can 是超级能力开关，后面直接加动作单词！' },
    method: { rule: '听词做动作 + 肯定回答', steps: ['① 边喊边跳：jump! run! swim! fly!', '② 别人问 Can you...? 会就答 Yes, I can!', '③ 大声跟读句子，解锁口语星星！'], speak: '边喊边做动作，被问Can you时回答Yes I can！' },
  },
  en_1b_u1: {
    principle: { title: '全家福称谓 + 高矮大小反义词', visual: 'en_fourline', summary: 'grandpa grandma father mother brother sister baby 把全家福挨个点名！tall/short、big/small 是成对的反义开关，说出外貌特征就能分清谁高谁小。', speak: '介绍家人说 This is my...，高的是 tall 矮的是 short，大小反义词成对记！' },
    method: { rule: 'Who\'s this? 回答 My + 家人', steps: ['① 看图问答：Who\'s this? → My mother.', '② 歌谣接龙：Where are you? → Here I am!', '③ 加特征夸家人：My father is tall. I love my family!'], speak: 'Who\'s this 问是谁，Here I am 说我在这，tall 和 short 夸一夸家人！' },
  },
  en_1b_u2: {
    principle: { title: '房间配活动 + Let\'s 提议开关', visual: 'en_fourline', summary: '房子像功能分区地图：bedroom 睡觉、kitchen 做饭吃饭、living room 玩耍看电视！Let\'s 是 let us 的收缩，后面直接带动词原形，邀请一气呵成。', speak: '卧室 sleep 厨房 cook，客厅 play，邀请朋友一起就喊 Let\'s...！' },
    method: { rule: 'Come to... 邀请 + in the + 房间', steps: ['① 开门迎客：Come to my house and have some tea!', '② 提议活动：Let\'s cook! Let\'s play!', '③ 猜位置：Where is Sammy? → He is in the bedroom.'], speak: 'Come to my house 来我家，Let\'s cook 一起做饭，藏在卧室 He is in the bedroom！' },
  },
  en_1b_u3: {
    principle: { title: '空间介词捉迷藏（in/on/under/behind）', visual: 'en_prep_demo', summary: '介词决定物品在空间里的坐标：in 在里面、on 贴在上面、under 在下面、behind 躲在后面！', speak: '四个方位小精灵：in在里面，on在上面，under在下面，behind在后面！' },
    method: { rule: '用手势比划介词位置', steps: ['① 握拳藏手指 = in，平放手背 = on', '② 放手掌底下 = under，藏手背后 = behind', '③ 回答 Where is...? 说 It is [介词] the ...'], speak: '用小手比划 in on under behind，回答位置句型超轻松！' },
  },
  en_1b_u4: {
    principle: { title: '观察句型 “I see...” + 特征词', visual: 'en_fourline', summary: '先说形容词大小快慢，再说动物名字，就能拼出超酷的描述：I see a big frog!（大青蛙）', speak: '英语形容词放在名字前面，比如 big cat 是大猫，green frog 是绿青蛙！' },
    method: { rule: '颜色/大小放前面，动物放后面', steps: ['① 反义形容词：big ↔ small，fast ↔ slow', '② 组句：I see a + 特征 + 动物', '③ 听音辨词 + 口语大声朗读！'], speak: '记住big对small，fast对slow，特征放动物前面！' },
  },
  en_1b_u5: {
    principle: { title: '愿望句型 “I want a...”', visual: 'en_fourline', summary: '表达想要什么小动物或物品，使用「I want a ...」，发音清楚又礼貌！', speak: '表达我想要一只宠物，用 I want a pet!' },
    method: { rule: '单数名词配 a + 声音模仿', steps: ['① 边模仿叫声边记词：cat 喵 / dog 汪 / bird 啾', '② 对话回答：I want a cat / rabbit!', '③ 在四线三格练习写 pet / cat / dog！'], speak: '模仿动物叫声记单词，用I want a说愿望！' },
  },
  en_1b_u6: {
    principle: { title: '礼貌点单 + a / an 切换规则！', visual: 'en_fourline', summary: '元音开头单词（apple / ice-cream）前要把 a 升级成 an！点单最后加个 please 更有礼貌！', speak: '元音开头前面用an，比如an apple和an ice-cream，点单记得加please！' },
    method: { rule: '元音用 an + 礼貌加 please', steps: ['① 记住两个必考：an ice-cream / an apple', '② 点单句型：I want an ice-cream! / Milk, please.', '③ 大声跟读练流畅口语！'], speak: '记住an apple和an ice-cream，点单加please最礼貌！' },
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
  '这波操作666！',
  '直接拿下！',
  '泰裤辣！',
  '遥遥领先！',
  '大脑CPU直接拉满！',
  '对面已经破防！',
  '秀翻全场，请求出战！',
  '稳稳拿捏！',
  '智商飙升1000点！',
  '教科书级绝杀！',
];

const COMBO_PRAISE_WORDS = [
  '遥遥领先！对面已经破防！',
  '泰裤辣！秀翻全场！',
  '大脑CPU直接拉满，起飞！',
  '智商飙升1000点，教科书级绝杀！',
];

const ENCOURAGE_WORDS = [
  '稳住别慌，咱能赢！',
  '护盾硬接，看原理反杀！',
  '差点绝杀！充波能量再来！',
  '大招在CD，先看解析反打！',
];

const VICTORY_LINES = [
  '全场MVP！',
  '这局稳赢，直接起飞！',
  '快领空投盲盒！',
];

export const DATA: any = {
  BALANCE,
  GRADES,
  SEMESTERS,
  SUBJECTS,
  BATTLE_THEMES,
  CARD_SERIES,
  CARDS,
  UNITS,
  CN_BANK,
  CN_PINYIN_BANK,
  CN_BLEND_BANK,
  CN_TRACE_BANK,
  MATH_POSITIONS,
  MATH_SHAPES_3D,
  MATH_SHAPES_2D,
  MATH_SHOP_ITEMS,
  EN_UNIT_DATA,
  LESSON_BLUEPRINTS,
  DIMSUM_REWARDS,
  PRAISE_WORDS,
  COMBO_PRAISE_WORDS,
  ENCOURAGE_WORDS,
  VICTORY_LINES,
};

export {
  BALANCE,
  GRADES,
  SEMESTERS,
  SUBJECTS,
  BATTLE_THEMES,
  CARD_SERIES,
  CARDS,
  UNITS,
  CN_BANK,
  CN_PINYIN_BANK,
  CN_BLEND_BANK,
  CN_TRACE_BANK,
  MATH_POSITIONS,
  MATH_SHAPES_3D,
  MATH_SHAPES_2D,
  MATH_SHOP_ITEMS,
  EN_UNIT_DATA,
  LESSON_BLUEPRINTS,
  DIMSUM_REWARDS,
  PRAISE_WORDS,
  COMBO_PRAISE_WORDS,
  ENCOURAGE_WORDS,
  VICTORY_LINES,
};

export default DATA;
