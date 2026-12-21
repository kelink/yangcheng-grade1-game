/**
 * 《羊城小状元：早茶闯关记》题库与平衡参数
 * 对齐广州市小学一年级：
 * - 语文：部编版（人教社）一年级上/下册
 * - 数学：人教版一年级上/下册（动态生成 + 具象化交互道具）
 * - 英语：广州出版社《英语口语》一年级第一、二册启蒙
 */
(function (root) {
  'use strict';

  const BALANCE = {
    version: 1,
    difficulties: {
      easy: {
        label: '入门',
        desc: '10以内加减 · 常见拼音与单词',
        roundLength: 9,
        mathMaxSum: 10,
        starsPerCorrect: 1,
        comboBonusAt: 3,
      },
      normal: {
        label: '进阶',
        desc: '20以内凑十 · 量词古诗 · 整点半点',
        roundLength: 12,
        mathMaxSum: 20,
        starsPerCorrect: 1,
        comboBonusAt: 3,
      },
      challenge: {
        label: '挑战',
        desc: '综合提速 · 20以内退位与进阶题',
        roundLength: 15,
        mathMaxSum: 20,
        starsPerCorrect: 2,
        comboBonusAt: 3,
      },
    },
    retryDelayQuestions: 2,
    maxHistoryEntries: 5,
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
      { id: 'all_round', icon: '🐐', name: '羊城小状元', desc: '综合闯关正确率 ≥ 85%' },
    ],
  };

  // ==================== 语文（部编版一年级） ====================
  const CN_PINYIN = [
    { char: '山', pinyin: 'shān', options: ['shān', 'sān', 'shán', 'shǎn'], hint: '翘舌音 sh，第一声平平读', emoji: '⛰️', level: 1 },
    { char: '水', pinyin: 'shuǐ', options: ['shuǐ', 'suǐ', 'shuí', 'shuì'], hint: '翘舌音 sh，第三声拐个弯', emoji: '💧', level: 1 },
    { char: '火', pinyin: 'huǒ', options: ['huǒ', 'huō', 'huó', 'huò'], hint: '第三声，先降后升', emoji: '🔥', level: 1 },
    { char: '日', pinyin: 'rì', options: ['rì', 'lì', 'rí', 'rǐ'], hint: '卷舌音 r，第四声干脆下降', emoji: '☀️', level: 1 },
    { char: '月', pinyin: 'yuè', options: ['yuè', 'yüè', 'yué', 'yè'], hint: '整体认读音节 yue，去掉两点', emoji: '🌙', level: 1 },
    { char: '花', pinyin: 'huā', options: ['huā', 'hā', 'huá', 'fā'], hint: '三拼音节 h-u-ā，第一声', emoji: '🌺', level: 1 },
    { char: '鸟', pinyin: 'niǎo', options: ['niǎo', 'liǎo', 'nǎo', 'niào'], hint: '鼻音 n，第三声', emoji: '🐦', level: 1 },
    { char: '鱼', pinyin: 'yú', options: ['yú', 'yǘ', 'yǔ', 'yù'], hint: '整体认读音节 yu，第二声往上扬', emoji: '🐟', level: 1 },
    { char: '马', pinyin: 'mǎ', options: ['mǎ', 'mā', 'má', 'mà'], hint: '第三声，小马跑得稳稳的', emoji: '🐴', level: 1 },
    { char: '云', pinyin: 'yún', options: ['yún', 'yǘn', 'yǔn', 'yìn'], hint: '整体认读音节 yun，第二声', emoji: '☁️', level: 1 },
    { char: '风', pinyin: 'fēng', options: ['fēng', 'fēn', 'hēng', 'féng'], hint: '后鼻音 eng，第一声', emoji: '🍃', level: 1 },
    { char: '羊', pinyin: 'yáng', options: ['yáng', 'yán', 'yǎng', 'ráng'], hint: '后鼻音 ang，第二声，广州五羊', emoji: '🐐', level: 1 },
    { char: '竹', pinyin: 'zhú', options: ['zhú', 'zú', 'zhǔ', 'zhù'], hint: '翘舌音 zh，第二声', emoji: '🎋', level: 2 },
    { char: '草', pinyin: 'cǎo', options: ['cǎo', 'chǎo', 'cáo', 'cào'], hint: '平舌音 c，第三声', emoji: '🌱', level: 2 },
    { char: '虫', pinyin: 'chóng', options: ['chóng', 'cóng', 'chón', 'zhóng'], hint: '翘舌音 ch + 后鼻音 ong', emoji: '🐛', level: 2 },
    { char: '星', pinyin: 'xīng', options: ['xīng', 'xīn', 'qīng', 'xíng'], hint: '后鼻音 ing，第一声', emoji: '⭐', level: 2 },
    { char: '春', pinyin: 'chūn', options: ['chūn', 'cūn', 'chún', 'chōng'], hint: '翘舌音 ch，第一声', emoji: '🌸', level: 2 },
    { char: '船', pinyin: 'chuán', options: ['chuán', 'cuán', 'chán', 'chuǎn'], hint: '三拼音节 ch-u-án，第二声', emoji: '⛵', level: 2 },
    { char: '桥', pinyin: 'qiáo', options: ['qiáo', 'jiáo', 'qáo', 'qiǎo'], hint: '声母 q，第二声，珠江上的桥', emoji: '🌉', level: 2 },
    { char: '蛙', pinyin: 'wā', options: ['wā', 'guā', 'wá', 'huā'], hint: '声母 w，第一声，小青蛙', emoji: '🐸', level: 2 },
    { char: '雨', pinyin: 'yǔ', options: ['yǔ', 'yǚ', 'yú', 'yù'], hint: '整体认读音节 yu，第三声', emoji: '🌧️', level: 1 },
    { char: '手', pinyin: 'shǒu', options: ['shǒu', 'sǒu', 'shóu', 'shòu'], hint: '翘舌音 sh，第三声', emoji: '✋', level: 1 },
    { char: '牙', pinyin: 'yá', options: ['yá', 'yā', 'yǎ', 'rǎ'], hint: '第二声，小月牙', emoji: '🦷', level: 2 },
    { char: '秋', pinyin: 'qiū', options: ['qiū', 'quī', 'qiú', 'qū'], hint: '复韵母 iu，声调标在 u 上', emoji: '🍂', level: 2 },
  ];

  const CN_ANTONYMS = [
    { word: '大', answer: '小', options: ['小', '多', '高', '长'], hint: '大象大，蚂蚁小', emoji: '🐘', level: 1 },
    { word: '多', answer: '少', options: ['少', '短', '低', '小'], hint: '虾饺很多，盘子剩很少', emoji: '🥟', level: 1 },
    { word: '上', answer: '下', options: ['下', '左', '前', '关'], hint: '小鸟飞上，雨滴落下', emoji: '⬆️', level: 1 },
    { word: '开', answer: '关', options: ['关', '出', '黑', '晚'], hint: '开门迎客，关门睡觉', emoji: '🚪', level: 1 },
    { word: '男', answer: '女', options: ['女', '老', '大', '左'], hint: '男生和女生', emoji: '🧒', level: 1 },
    { word: '黑', answer: '白', options: ['白', '亮', '红', '新'], hint: '夜晚黑，白云白', emoji: '🐼', level: 1 },
    { word: '长', answer: '短', options: ['短', '扁', '浅', '细'], hint: '长颈鹿脖子长，小兔尾巴短', emoji: '🦒', level: 1 },
    { word: '远', answer: '近', options: ['近', '高', '低', '慢'], hint: '白云很远，书桌很近', emoji: '🔭', level: 2 },
    { word: '来', answer: '去', options: ['去', '走', '进', '上'], hint: '春去花还在，人来鸟不惊', emoji: '🚶', level: 2 },
    { word: '早', answer: '晚', options: ['晚', '明', '前', '快'], hint: '广州早茶在早上，夜市在晚上', emoji: '🌅', level: 1 },
    { word: '正', answer: '反', options: ['反', '歪', '坏', '斜'], hint: '正面反面', emoji: '🪙', level: 2 },
    { word: '东', answer: '西', options: ['西', '南', '北', '中'], hint: '太阳东升西落', emoji: '🧭', level: 2 },
    { word: '前', answer: '后', options: ['后', '左', '右', '外'], hint: '前面和后面', emoji: '👣', level: 1 },
    { word: '左', answer: '右', options: ['右', '前', '上', '里'], hint: '左手和右手', emoji: '🙌', level: 1 },
    { word: '里', answer: '外', options: ['外', '上', '下', '中'], hint: '蒸笼里面，蒸笼外面', emoji: '📦', level: 2 },
    { word: '高', answer: '矮', options: ['矮', '小', '短', '少'], hint: '广州塔很高，小草很矮', emoji: '🗼', level: 2 },
    { word: '快', answer: '慢', options: ['慢', '轻', '小', '短'], hint: '小兔快，乌龟慢', emoji: '🐢', level: 2 },
    { word: '笑', answer: '哭', options: ['哭', '唱', '说', '喊'], hint: '开心笑，难过哭', emoji: '😊', level: 1 },
  ];

  const CN_CLASSIFIERS = [
    { prefix: '一', noun: '牛', answer: '头', options: ['头', '只', '条', '朵'], hint: '大动物常用“头”', emoji: '🐄', level: 1 },
    { prefix: '一', noun: '小鸟', answer: '只', options: ['只', '头', '把', '本'], hint: '小鸟、小猫常用“只”', emoji: '🐦', level: 1 },
    { prefix: '一', noun: '小鱼', answer: '条', options: ['条', '朵', '颗', '本'], hint: '长长弯弯的鱼儿用“条”', emoji: '🐟', level: 1 },
    { prefix: '一', noun: '木棉花', answer: '朵', options: ['朵', '条', '只', '双'], hint: '花儿和云朵都用“朵”', emoji: '🌺', level: 1 },
    { prefix: '一', noun: '课本', answer: '本', options: ['本', '支', '个', '片'], hint: '书本用“本”', emoji: '📘', level: 1 },
    { prefix: '一', noun: '铅笔', answer: '支', options: ['支', '本', '把', '双'], hint: '细长笔类用“支”', emoji: '✏️', level: 1 },
    { prefix: '一', noun: '星星', answer: '颗', options: ['颗', '朵', '条', '把'], hint: '圆圆小小的星用“颗”', emoji: '⭐', level: 2 },
    { prefix: '一', noun: '雨伞', answer: '把', options: ['把', '张', '朵', '头'], hint: '有手柄能握住的用“把”', emoji: '☂️', level: 2 },
    { prefix: '一', noun: '筷子', answer: '双', options: ['双', '条', '个', '片'], hint: '成对的筷子、鞋子用“双”', emoji: '🥢', level: 2 },
    { prefix: '一', noun: '苹果', answer: '个', options: ['个', '条', '把', '双'], hint: '大大的水果常用“个”', emoji: '🍎', level: 1 },
    { prefix: '一', noun: '叶子', answer: '片', options: ['片', '颗', '头', '本'], hint: '扁扁薄薄的叶子用“片”', emoji: '🍃', level: 2 },
    { prefix: '一', noun: '白鸭', answer: '只', options: ['只', '头', '颗', '支'], hint: '鸭子常用“只”', emoji: '🦆', level: 1 },
    { prefix: '一', noun: '虾饺', answer: '笼', options: ['笼', '双', '把', '本'], hint: '广州早茶点心装在蒸笼里，叫一笼', emoji: '🥟', level: 2 },
    { prefix: '一', noun: '书包', answer: '个', options: ['个', '支', '条', '朵'], hint: '一个书包', emoji: '🎒', level: 1 },
  ];

  const CN_POEMS = [
    {
      title: '《咏鹅》',
      line: '鹅，鹅，鹅，曲项向天 ___。',
      answer: '歌',
      options: ['歌', '河', '草', '波'],
      hint: '白毛浮绿水，红掌拨清波',
      emoji: '🦢',
      level: 1,
    },
    {
      title: '《咏鹅》',
      line: '白毛浮绿 ___，红掌拨清波。',
      answer: '水',
      options: ['水', '火', '云', '风'],
      hint: '大白鹅在水面上游泳呀',
      emoji: '🦢',
      level: 1,
    },
    {
      title: '《画》',
      line: '远看 ___ 有色，近听水无声。',
      answer: '山',
      options: ['山', '云', '天', '花'],
      hint: '春去花还在，人来鸟不惊',
      emoji: '🖼️',
      level: 1,
    },
    {
      title: '《画》',
      line: '春去花还在，人来 ___ 不惊。',
      answer: '鸟',
      options: ['鸟', '鱼', '马', '羊'],
      hint: '画上的小动物不怕人呢',
      emoji: '🖼️',
      level: 1,
    },
    {
      title: '《悯农》',
      line: '锄禾日当 ___，汗滴禾下土。',
      answer: '午',
      options: ['午', '早', '晚', '夜'],
      hint: '中午太阳最大，农民伯伯真辛苦',
      emoji: '🌾',
      level: 2,
    },
    {
      title: '《悯农》',
      line: '谁知盘中餐，粒粒皆 ___ 苦。',
      answer: '辛',
      options: ['辛', '香', '甜', '小'],
      hint: '不浪费每一粒米饭，粒粒皆辛苦',
      emoji: '🍚',
      level: 2,
    },
    {
      title: '《静夜思》',
      line: '床前明月 ___，疑是地上霜。',
      answer: '光',
      options: ['光', '花', '风', '雨'],
      hint: '明亮的月亮照在床前',
      emoji: '🌙',
      level: 1,
    },
    {
      title: '《静夜思》',
      line: '举头望明月，低头思 ___ 乡。',
      answer: '故',
      options: ['故', '古', '家', '老'],
      hint: '李白在想念他的故乡',
      emoji: '🌙',
      level: 2,
    },
    {
      title: '《江南》',
      line: '江南可采莲，莲叶何 ___ ___。',
      answer: '田田',
      options: ['田田', '圆圆', '红红', '大大'],
      hint: '鱼戏莲叶间，荷叶一片连一片',
      emoji: '🪷',
      level: 2,
    },
    {
      title: '《古朗月行》',
      line: '小时不识月，呼作白玉 ___。',
      answer: '盘',
      options: ['盘', '球', '镜', '碗'],
      hint: '圆圆的月亮像洁白的玉盘',
      emoji: '🌕',
      level: 2,
    },
    {
      title: '《风》',
      line: '解落三秋叶，能开 ___ 月花。',
      answer: '二',
      options: ['二', '三', '五', '十'],
      hint: '过江千尺浪，入竹万竿斜',
      emoji: '🍃',
      level: 2,
    },
  ];

  // ==================== 数学立体图形（SVG 绘制） ====================
  const MATH_SHAPES = [
    { id: 'cube', name: '正方体', hint: '6 个面都是方方正正的正方形，像骰子和魔方', level: 1 },
    { id: 'cuboid', name: '长方体', hint: '像文具盒、牛奶盒和砖头，长长方方的', level: 1 },
    { id: 'cylinder', name: '圆柱', hint: '上下两个圆圆平平的面，像水杯和易拉罐', level: 1 },
    { id: 'sphere', name: '球', hint: '圆滚滚的，往哪个方向都会滚，像皮球和西瓜', level: 1 },
  ];

  // ==================== 英语（广州出版社《英语口语》一年级） ====================
  const EN_WORDS = [
    // 颜色
    { en: 'red', zh: '红色', category: '颜色', color: '#E84A5F', emoji: '🍎', level: 1 },
    { en: 'blue', zh: '蓝色', category: '颜色', color: '#2F80ED', emoji: '🐳', level: 1 },
    { en: 'yellow', zh: '黄色', category: '颜色', color: '#F2C94C', emoji: '🍌', level: 1 },
    { en: 'green', zh: '绿色', category: '颜色', color: '#27AE60', emoji: '🐸', level: 1 },
    { en: 'orange', zh: '橙色', category: '颜色', color: '#F2994A', emoji: '🍊', level: 1 },
    { en: 'pink', zh: '粉色', category: '颜色', color: '#EC6FA9', emoji: '🌸', level: 1 },
    { en: 'purple', zh: '紫色', category: '颜色', color: '#8E63D2', emoji: '🍇', level: 2 },
    { en: 'black', zh: '黑色', category: '颜色', color: '#333642', emoji: '🐼', level: 2 },
    { en: 'white', zh: '白色', category: '颜色', color: '#DDE5EE', emoji: '☁️', level: 2 },
    // 数字 1-10
    { en: 'one', zh: '1 (一)', category: '数字', emoji: '1️⃣', level: 1 },
    { en: 'two', zh: '2 (二)', category: '数字', emoji: '2️⃣', level: 1 },
    { en: 'three', zh: '3 (三)', category: '数字', emoji: '3️⃣', level: 1 },
    { en: 'four', zh: '4 (四)', category: '数字', emoji: '4️⃣', level: 1 },
    { en: 'five', zh: '5 (五)', category: '数字', emoji: '5️⃣', level: 1 },
    { en: 'six', zh: '6 (六)', category: '数字', emoji: '6️⃣', level: 1 },
    { en: 'seven', zh: '7 (七)', category: '数字', emoji: '7️⃣', level: 2 },
    { en: 'eight', zh: '8 (八)', category: '数字', emoji: '8️⃣', level: 2 },
    { en: 'nine', zh: '9 (九)', category: '数字', emoji: '9️⃣', level: 2 },
    { en: 'ten', zh: '10 (十)', category: '数字', emoji: '🔟', level: 1 },
    // 动物
    { en: 'cat', zh: '小猫', category: '动物', emoji: '🐱', level: 1 },
    { en: 'dog', zh: '小狗', category: '动物', emoji: '🐶', level: 1 },
    { en: 'duck', zh: '鸭子', category: '动物', emoji: '🦆', level: 1 },
    { en: 'bird', zh: '小鸟', category: '动物', emoji: '🐦', level: 1 },
    { en: 'fish', zh: '小鱼', category: '动物', emoji: '🐟', level: 1 },
    { en: 'rabbit', zh: '兔子', category: '动物', emoji: '🐰', level: 1 },
    { en: 'pig', zh: '小猪', category: '动物', emoji: '🐷', level: 1 },
    { en: 'bear', zh: '小熊', category: '动物', emoji: '🐻', level: 2 },
    // 水果与食物
    { en: 'apple', zh: '苹果', category: '水果食物', emoji: '🍎', level: 1 },
    { en: 'banana', zh: '香蕉', category: '水果食物', emoji: '🍌', level: 1 },
    { en: 'pear', zh: '梨子', category: '水果食物', emoji: '🍐', level: 1 },
    { en: 'milk', zh: '牛奶', category: '水果食物', emoji: '🥛', level: 1 },
    { en: 'egg', zh: '鸡蛋', category: '水果食物', emoji: '🥚', level: 1 },
    { en: 'cake', zh: '蛋糕', category: '水果食物', emoji: '🎂', level: 1 },
    { en: 'rice', zh: '米饭', category: '水果食物', emoji: '🍚', level: 2 },
    { en: 'bread', zh: '面包', category: '水果食物', emoji: '🍞', level: 2 },
    // 文具与身体
    { en: 'book', zh: '书本', category: '文具', emoji: '📘', level: 1 },
    { en: 'pen', zh: '钢笔', category: '文具', emoji: '🖊️', level: 1 },
    { en: 'pencil', zh: '铅笔', category: '文具', emoji: '✏️', level: 1 },
    { en: 'ruler', zh: '尺子', category: '文具', emoji: '📏', level: 2 },
    { en: 'bag', zh: '书包', category: '文具', emoji: '🎒', level: 1 },
    { en: 'eye', zh: '眼睛', category: '身体', emoji: '👁️', level: 1 },
    { en: 'ear', zh: '耳朵', category: '身体', emoji: '👂', level: 1 },
    { en: 'nose', zh: '鼻子', category: '身体', emoji: '👃', level: 1 },
    { en: 'mouth', zh: '嘴巴', category: '身体', emoji: '👄', level: 2 },
    { en: 'hand', zh: '手', category: '身体', emoji: '✋', level: 1 },
    // 家庭
    { en: 'dad', zh: '爸爸', category: '家庭', emoji: '👨', level: 1 },
    { en: 'mum', zh: '妈妈', category: '家庭', emoji: '👩', level: 1 },
    { en: 'brother', zh: '哥哥/弟弟', category: '家庭', emoji: '👦', level: 2 },
    { en: 'sister', zh: '姐姐/妹妹', category: '家庭', emoji: '👧', level: 2 },
  ];

  const EN_PHRASES = [
    {
      en: 'Good morning!',
      zh: '早上好！',
      situation: '早上走进校门，见到老师应该说？',
      answer: 'Good morning!',
      options: ['Good morning!', 'Good night!', 'Goodbye!', 'Thank you!'],
      emoji: '🌅',
      hint: '早上见面打招呼用 Good morning',
      level: 1,
    },
    {
      en: 'Thank you!',
      zh: '谢谢你！',
      situation: '同学借给你一块橡皮，你应该说？',
      answer: 'Thank you!',
      options: ['Thank you!', 'Hello!', 'Goodbye!', 'I am sorry.'],
      emoji: '🙏',
      hint: '表达感谢说 Thank you!',
      level: 1,
    },
    {
      en: 'Goodbye!',
      zh: '再见！',
      situation: '放学了，挥挥手跟朋友说？',
      answer: 'Goodbye!',
      options: ['Goodbye!', 'Good morning!', 'Hi!', 'Sit down!'],
      emoji: '👋',
      hint: '说再见用 Goodbye / Bye-bye',
      level: 1,
    },
    {
      en: 'Nice to meet you.',
      zh: '很高兴认识你。',
      situation: '认识新同学时，可以礼貌地说？',
      answer: 'Nice to meet you.',
      options: ['Nice to meet you.', 'Good night.', 'Stand up.', 'Thank you.'],
      emoji: '🤝',
      hint: '初次见面常用 Nice to meet you.',
      level: 2,
    },
    {
      en: "I'm sorry.",
      zh: '对不起。',
      situation: '不小心撞到了小朋友，应该说？',
      answer: "I'm sorry.",
      options: ["I'm sorry.", 'Thank you!', 'Hello!', 'Good afternoon!'],
      emoji: '🙇',
      hint: '道歉时说 I am sorry.',
      level: 2,
    },
    {
      en: 'Good night!',
      zh: '晚安！',
      situation: '晚上准备上床睡觉，对爸爸妈妈说？',
      answer: 'Good night!',
      options: ['Good night!', 'Good morning!', 'Hello!', 'How are you?'],
      emoji: '🌙',
      hint: '睡前道晚安用 Good night!',
      level: 1,
    },
  ];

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
    '劲啊！答对啦！',
    '哇，真系叻！',
    '太棒了，继续冲！',
    '小状元就是你！',
    '真聪明，拿一笼点心！',
    '漂亮！全对连击！',
  ];

  const DATA = {
    BALANCE,
    CN_PINYIN,
    CN_ANTONYMS,
    CN_CLASSIFIERS,
    CN_POEMS,
    MATH_SHAPES,
    EN_WORDS,
    EN_PHRASES,
    DIMSUM_REWARDS,
    PRAISE_WORDS,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DATA;
  } else {
    root.GZ_GRADE1_DATA = DATA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
