// @ts-nocheck
/**
 * 《羊城超能特训营 · 知识大乱斗》v7 纯确定性游戏引擎
 * 100% 完整迁移自 v6.0.0 + 新增 arcadeStats & campaign 存档无损迁移（v7 ← v6 ← v5 ← v4 ← v3 ← v2 ← v1）
 */
import {
  applyMissionStartPerk,
  computeIncomingDamage,
  computeShotDamage,
  createDefaultCampaign,
  getBossPhase,
  normalizeCampaign,
  resolveMissionOutcome,
} from '../campaign/campaign.ts';

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function uniqueChoices(answer, pool, count, rng) {
  const set = [answer];
  const shuffled = shuffle(pool.filter((x) => String(x) !== String(answer)), rng);
  for (const item of shuffled) {
    if (set.length >= count) break;
    if (!set.some((x) => String(x) === String(item))) set.push(item);
  }
  return shuffle(set, rng);
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function createDefaultAudioSettings() {
  return {
    zhVoiceURI: '',
    enVoiceURI: '',
    speed: 'normal', // slow | normal | brisk
    sfxOn: true,
    speechOn: true,
    bgmOn: false,
    praiseVoiceOn: true,
    npcEnabled: true,
    reduceMotion: false,
    shakeStrength: 1,
    reduceFlash: false,
  };
}

function createDefaultProgress() {
  return {
    totalStars: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    bySubject: {
      cn: { answered: 0, correct: 0 },
      math: { answered: 0, correct: 0 },
      en: { answered: 0, correct: 0 },
    },
    unitStats: {}, // { [unitId]: { runs, bestAccuracy, stars } }
    firstClearedUnits: {}, // { [unitId]: true }
    badges: [],
    history: [],
    weakSpots: [],
    today: { date: '', answered: 0, correct: 0 },
    grade: 1,
    semester: '1A',
    subject: 'cn',
    difficulty: 'normal',
    practiceLength: 12, // 8 | 12 | 16
    battleTheme: 'delta', // delta | titan | eggy | pvz
    coins: 25,
    cards: {}, // { [cardId]: count }
    arcadeStats: {}, // { [gameId]: { runs, bestScore, bestCombo, bestTier, totalCoins } }
    campaign: createDefaultCampaign(),
    soundOn: true,
    speechOn: true,
    audioSettings: createDefaultAudioSettings(),
  };
}

function migrateProgress(raw, data) {
  const def = createDefaultProgress();
  const startCoins = (data && data.BALANCE && data.BALANCE.economy && typeof data.BALANCE.economy.startingCoins === 'number')
    ? data.BALANCE.economy.startingCoins
    : 25;
  const defaultLen = (data && data.BALANCE && typeof data.BALANCE.defaultPracticeLength === 'number')
    ? data.BALANCE.defaultPracticeLength
    : 12;
  def.coins = startCoins;
  def.practiceLength = defaultLen;
  if (!raw || typeof raw !== 'object') return def;

  const p = Object.assign({}, def, clone(raw));
  if (!p.bySubject || typeof p.bySubject !== 'object') p.bySubject = def.bySubject;
  ['cn', 'math', 'en'].forEach((k) => {
    if (!p.bySubject[k]) p.bySubject[k] = { answered: 0, correct: 0 };
  });
  if (!p.unitStats || typeof p.unitStats !== 'object') p.unitStats = {};
  if (!raw.firstClearedUnits || typeof raw.firstClearedUnits !== 'object') {
    p.firstClearedUnits = {};
    for (const [uid, st] of Object.entries(p.unitStats)) {
      if (st && st.stars >= 1) p.firstClearedUnits[uid] = true;
    }
  }
  if (!Array.isArray(p.badges)) p.badges = [];
  if (!Array.isArray(p.history)) p.history = [];
  if (!Array.isArray(p.weakSpots)) p.weakSpots = [];
  if (!p.today || typeof p.today !== 'object') p.today = { date: '', answered: 0, correct: 0 };
  if (p.grade !== 1) p.grade = 1;
  if (!['1A', '1B', 'all'].includes(p.semester)) p.semester = '1A';
  if (!['cn', 'math', 'en'].includes(p.subject)) p.subject = 'cn';
  if (!data || !data.BALANCE || !data.BALANCE.difficulties[p.difficulty]) p.difficulty = 'normal';
  if (![8, 12, 16].includes(Number(p.practiceLength))) p.practiceLength = defaultLen;
  else p.practiceLength = Number(p.practiceLength);
  // Always unify battleTheme onto the single Delta Force tactical storyline while preserving legacy saves
  p.battleTheme = 'delta';
  if (typeof p.coins !== 'number' || Number.isNaN(p.coins) || p.coins < 0) p.coins = startCoins;
  if (!p.cards || typeof p.cards !== 'object' || Array.isArray(p.cards)) p.cards = {};
  if (!p.arcadeStats || typeof p.arcadeStats !== 'object' || Array.isArray(p.arcadeStats)) p.arcadeStats = {};
  p.campaign = normalizeCampaign(raw.campaign);

  const aDef = createDefaultAudioSettings();
  if (raw.audioSettings && typeof raw.audioSettings === 'object') {
    p.audioSettings = Object.assign({}, aDef, clone(raw.audioSettings));
  } else {
    p.audioSettings = Object.assign({}, aDef, {
      sfxOn: typeof raw.soundOn === 'boolean' ? raw.soundOn : true,
      speechOn: typeof raw.speechOn === 'boolean' ? raw.speechOn : true,
    });
  }
  if (!['slow', 'normal', 'brisk'].includes(p.audioSettings.speed)) p.audioSettings.speed = 'normal';
  p.audioSettings.npcEnabled = p.audioSettings.npcEnabled !== false;
  p.soundOn = Boolean(p.audioSettings.sfxOn);
  p.speechOn = Boolean(p.audioSettings.speechOn);
  return p;
}

function getTodayKey(nowMs) {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function unitById(data, unitId) {
  return data.UNITS.find((u) => u.id === unitId) || null;
}

function createGameEngine(data, options) {
  if (!data || !data.BALANCE || !Array.isArray(data.UNITS)) {
    throw new Error('createGameEngine requires GZ_GRADE1_DATA');
  }
  const opts = options || {};
  const nowFn = typeof opts.now === 'function' ? opts.now : () => Date.now();
  let seed = (opts.seed >>> 0) || 20261221;
  let rng = mulberry32(seed);
  let seq = 0;

  let progress = migrateProgress(opts.progress, data);

  let phase = 'ready'; // ready | playing | paused | settled
  let activeRun = null;

  function nextId(prefix) {
    seq += 1;
    return `${prefix}_${seed}_${seq}`;
  }

  // ==================== 语文按单元强化出题（识字 + 拼音 + 拼读 + 田字格） ====================
  function makeCnUnitChoice(unitId, usedKeys, tagFilter = null, excludeKey = null) {
    const unitMeta = unitById(data, unitId);
    const bankAll = data.CN_BANK.filter((x) => x.unit === unitId);
    const keyOf = (x) => `cn_${x.unit}_${x.prompt}_${x.big}`;
    const usable = (x) => keyOf(x) !== excludeKey && !usedKeys.has(keyOf(x));
    const freshTag = tagFilter ? bankAll.filter((x) => x.tag === tagFilter && usable(x)) : [];
    const freshAny = bankAll.filter(usable);
    const pool = freshTag.length
      ? freshTag
      : freshAny.length
        ? freshAny
        : bankAll.filter((x) => keyOf(x) !== excludeKey);
    const item = pick(pool.length ? pool : bankAll, rng);
    usedKeys.add(keyOf(item));
    const isPoem = item.big && item.big.length >= 7;
    return {
      id: nextId('cn'),
      key: `cn_${item.unit}_${item.tag}`,
      subject: 'cn',
      unitId,
      unitCode: unitMeta ? unitMeta.code : '',
      kind: 'cn_unit',
      bankTag: item.tag,
      bankKey: keyOf(item),
      tag: `${unitMeta ? unitMeta.code + ' · ' : ''}${item.tag}`,
      prompt: item.prompt,
      bigDisplay: item.big,
      isPoem,
      emoji: item.emoji,
      speakText: item.speak || item.prompt,
      speakLang: 'zh-CN',
      hint: item.hint,
      explain: item.explain,
      options: shuffle(item.opts, rng).map((o) => ({ value: o, label: o })),
      answer: item.ans,
      topicLabel: `语文·${item.tag}`,
    };
  }

  function makeCnPinyinTone(unitId, usedKeys) {
    const unitMeta = unitById(data, unitId);
    const unitPool = (data.CN_PINYIN_BANK || []).filter((x) => x.unit === unitId);
    const pool = unitPool.length ? unitPool : (data.CN_PINYIN_BANK || []);
    if (!pool.length) return makeCnUnitChoice(unitId, usedKeys);
    const fresh = pool.filter((x) => !usedKeys.has(`cn_py_${x.unit}_${x.char}_${x.ans}`));
    const item = pick(fresh.length ? fresh : pool, rng);
    usedKeys.add(`cn_py_${item.unit}_${item.char}_${item.ans}`);
    return {
      id: nextId('cn_py'),
      subject: 'cn',
      unitId,
      unitCode: unitMeta ? unitMeta.code : '',
      kind: 'cn_pinyin_tone',
      tag: `${unitMeta ? unitMeta.code + ' · ' : ''}拼音辨音`,
      prompt: item.prompt,
      bigDisplay: item.char,
      emoji: item.emoji,
      speakText: item.speak || item.char,
      speakLang: 'zh-CN',
      speakOptions: true,
      hint: item.hint,
      options: shuffle(item.opts, rng).map((o) => ({ value: o, label: o, speak: o.replace(/（.*）/, '') })),
      answer: item.ans,
      topicLabel: '语文·拼音声调',
    };
  }

  function makeCnBlend(unitId, usedKeys) {
    const unitMeta = unitById(data, unitId);
    const unitPool = (data.CN_BLEND_BANK || []).filter((x) => x.unit === unitId);
    const pool = unitPool.length ? unitPool : (data.CN_BLEND_BANK || []);
    if (!pool.length) return makeCnUnitChoice(unitId, usedKeys);
    const fresh = pool.filter((x) => !usedKeys.has(`cn_bl_${x.syllable}_${x.char}`));
    const item = pick(fresh.length ? fresh : pool, rng);
    usedKeys.add(`cn_bl_${item.syllable}_${item.char}`);
    const opts = shuffle([item.char, ...(item.distractors || []).slice(0, 3)], rng);
    return {
      id: nextId('cn_bl'),
      subject: 'cn',
      unitId,
      unitCode: unitMeta ? unitMeta.code : '',
      kind: 'cn_blend',
      tag: `${unitMeta ? unitMeta.code + ' · ' : ''}互动拼读`,
      prompt: '先点声母、韵母听声音，再点「拼一拼！」合体找汉字：',
      bigDisplay: '',
      blend: clone(item),
      speakText: `${item.initial}，${item.toneFinal}，${item.syllable}，${item.word}`,
      speakLang: 'zh-CN',
      hint: `${item.tip} 合起来读作 ${item.syllable}「${item.char}」（${item.word}）`,
      options: opts.map((c) => ({ value: c, label: c })),
      answer: item.char,
      topicLabel: '语文·拼音拼读',
    };
  }

  function makeCnTrace(unitId, usedKeys) {
    const unitMeta = unitById(data, unitId);
    const unitPool = (data.CN_TRACE_BANK || []).filter((x) => x.unit === unitId);
    const pool = unitPool.length ? unitPool : (data.CN_TRACE_BANK || []);
    if (!pool.length) return makeCnUnitChoice(unitId, usedKeys);
    const fresh = pool.filter((x) => !usedKeys.has(`cn_tr_${x.char}`));
    const item = pick(fresh.length ? fresh : pool, rng);
    usedKeys.add(`cn_tr_${item.char}`);
    return {
      id: nextId('cn_tr'),
      subject: 'cn',
      unitId,
      unitCode: unitMeta ? unitMeta.code : '',
      kind: 'cn_trace',
      interactive: true,
      tag: `${unitMeta ? unitMeta.code + ' · ' : ''}田字格书写`,
      prompt: `在田字格里一笔一划临摹「${item.char}」（${item.pinyin} · ${item.strokes}画）：`,
      bigDisplay: '',
      trace: { mode: 'tianzige', target: item.char, pinyin: item.pinyin, strokes: item.strokes, tip: item.tip },
      speakText: `${item.char}，${item.pinyin}，共 ${item.strokes} 画。${item.tip}`,
      speakLang: 'zh-CN',
      hint: `共 ${item.strokes} 画 · ${item.tip}`,
      options: [{ value: '__PASS__', label: '写好啦！' }],
      answer: '__PASS__',
      topicLabel: '语文·田字格书写',
    };
  }

  function makeCnForUnit(unitId, usedKeys, slotIdx) {
    // Guarantee varied mix including pinyin, interactive blending, and Tianzige writing in every unit run!
    if (slotIdx === 2) return makeCnPinyinTone(unitId, usedKeys);
    if (slotIdx === 4) return makeCnBlend(unitId, usedKeys);
    if (slotIdx === 6) return makeCnTrace(unitId, usedKeys);
    if (slotIdx === 10) return makeCnBlend(unitId, usedKeys);
    if (slotIdx === 13) return makeCnTrace(unitId, usedKeys);
    return makeCnUnitChoice(unitId, usedKeys);
  }

  // ==================== 数学按单元出题（100% 附带准确 mathAnim 原理动画元数据） ====================
  function makeMathForUnit(unitId, usedKeys) {
    const unitMeta = unitById(data, unitId);
    const tagPrefix = unitMeta ? `${unitMeta.code} · ` : '';

    if (unitId === 'math_1a_u0') {
      const fresh = data.MATH_POSITIONS.filter((x) => !usedKeys.has(`m_pos_${x.prompt}`));
      const item = pick(fresh.length ? fresh : data.MATH_POSITIONS, rng);
      usedKeys.add(`m_pos_${item.prompt}`);
      return {
        id: nextId('m_pos'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'position',
        tag: `${tagPrefix}找一找方位`,
        prompt: item.prompt,
        bigDisplay: '',
        visual: { type: 'position', scene: item.scene },
        mathAnim: { type: 'frog_line', start: 3, delta: item.scene === '左' ? -2 : 2, end: item.scene === '左' ? 1 : 5, min: 0, max: 6 },
        speakText: item.speak,
        speakLang: 'zh-CN',
        hint: item.hint,
        options: shuffle(item.opts, rng).map((o) => ({ value: o, label: o })),
        answer: item.ans,
        topicLabel: '数学·上下左右方位',
      };
    }

    if (unitId === 'math_1a_u1') {
      const r = rng();
      if (r < 0.35) {
        const total = 2 + Math.floor(rng() * 4); // 2..5
        const left = 1 + Math.floor(rng() * (total - 1));
        const ans = total - left;
        return {
          id: nextId('m_bond5'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'bond5',
          tag: `${tagPrefix}分与合`,
          prompt: `${total} 可以分成 ${left} 和几？`,
          bigDisplay: `${total} = ${left} + □`,
          visual: { type: 'takeaway', a: total, b: left },
          mathAnim: { type: 'bonds', total, left, right: ans, mode: 'split' },
          speakText: `${total} 可以分成 ${left} 和几？`,
          speakLang: 'zh-CN',
          hint: `划掉 ${left} 个，看还剩下几个就是答案！`,
          options: uniqueChoices(ans, [0, 1, 2, 3, 4, 5], 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·5以内分与合',
        };
      }
      if (r < 0.7) {
        const a = 1 + Math.floor(rng() * 4);
        const b = 1 + Math.floor(rng() * (5 - a));
        const ans = a + b;
        const useFrog = rng() < 0.5;
        return {
          id: nextId('m_add5'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'add5',
          tag: `${tagPrefix}5以内加法`,
          prompt: `盘子里合起来有几个点心？`,
          bigDisplay: `${a} + ${b} = ?`,
          visual: { type: 'tenframe', a, b, target: 5 },
          mathAnim: useFrog
            ? { type: 'frog_line', start: a, delta: b, end: ans, min: 0, max: 6 }
            : { type: 'bonds', total: ans, left: a, right: b, mode: 'join' },
          speakText: `${a} 加 ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `左边 ${a} 个，右边 ${b} 个，合起来数一数`,
          options: uniqueChoices(ans, [0, 1, 2, 3, 4, 5], 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·5以内加法',
        };
      }
      const a = 2 + Math.floor(rng() * 4);
      const b = 1 + Math.floor(rng() * a);
      const ans = a - b;
      return {
        id: nextId('m_sub5'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'sub5',
        tag: `${tagPrefix}5以内减法`,
        prompt: `吃掉 ${b} 个，还剩几个？`,
        bigDisplay: `${a} - ${b} = ?`,
        visual: { type: 'takeaway', a, b },
        mathAnim: { type: 'frog_line', start: a, delta: -b, end: ans, min: 0, max: 5 },
        speakText: `${a} 减 ${b} 等于几？`,
        speakLang: 'zh-CN',
        hint: `数一数还亮着的点心有几个`,
        options: uniqueChoices(ans, [0, 1, 2, 3, 4, 5], 4, rng).map((n) => ({ value: String(n), label: String(n) })),
        answer: String(ans),
        topicLabel: '数学·5以内减法',
      };
    }

    if (unitId === 'math_1a_u2') {
      const r = rng();
      if (r < 0.24) {
        const left = 1 + Math.floor(rng() * 10);
        const right = rng() < 0.25 ? left : 1 + Math.floor(rng() * 10);
        const ans = left > right ? '>' : left < right ? '<' : '=';
        return {
          id: nextId('m_cmp10'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'compare',
          tag: `${tagPrefix}鳄鱼比大小`,
          prompt: '鳄鱼大嘴朝向更大的一边：',
          bigDisplay: `${left} ○ ${right}`,
          visual: { type: 'compare', left, right },
          mathAnim: { type: 'frog_line', start: left, delta: right - left, end: right, min: 0, max: 11 },
          speakText: `${left} 和 ${right} 比大小`,
          speakLang: 'zh-CN',
          hint: '大口朝大数，尖尖朝小数，一样大填等于号',
          options: [
            { value: '>', label: '> 大于' },
            { value: '<', label: '< 小于' },
            { value: '=', label: '= 等于' },
          ],
          answer: ans,
          topicLabel: '数学·10以内比大小',
        };
      }
      if (r < 0.45) {
        const total = 6 + Math.floor(rng() * 5); // 6..10
        const left = 1 + Math.floor(rng() * (total - 1));
        const ans = total - left;
        return {
          id: nextId('m_miss10'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'missing10',
          tag: `${tagPrefix}分与合填空`,
          prompt: `蒸笼里凑 ${total} 个，已经放了 ${left} 个，还要放几个？`,
          bigDisplay: `${left} + □ = ${total}`,
          visual: { type: 'tenframe', a: left, b: 0, target: 10 },
          mathAnim: { type: 'bonds', total, left, right: ans, mode: 'split' },
          speakText: `${left} 加几等于 ${total}？`,
          speakLang: 'zh-CN',
          hint: `把 ${total} 分成 ${left} 和 ${ans}`,
          options: uniqueChoices(ans, [ans - 2, ans - 1, ans + 1, ans + 2, total].filter((n) => n >= 0 && n <= 10), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·6~10分与合',
        };
      }
      if (r < 0.72) {
        const a = 1 + Math.floor(rng() * 8);
        const b = 1 + Math.floor(rng() * (10 - a));
        const ans = a + b;
        return {
          id: nextId('m_add10'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'add10',
          tag: `${tagPrefix}10以内加法`,
          prompt: '十格能量盘里一共有几个？',
          bigDisplay: `${a} + ${b} = ?`,
          visual: { type: 'tenframe', a, b, target: 10 },
          mathAnim: { type: 'frog_line', start: a, delta: b, end: ans, min: 0, max: 11 },
          speakText: `${a} 加 ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `先看 ${a}，再向右跳 ${b} 下！`,
          options: uniqueChoices(ans, [ans - 2, ans - 1, ans + 1, ans + 2, 10].filter((n) => n >= 0 && n <= 12), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·6~10加减法',
        };
      }
      const a = 6 + Math.floor(rng() * 5);
      const b = 1 + Math.floor(rng() * (a - 1));
      const ans = a - b;
      return {
        id: nextId('m_sub10'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'sub10',
        tag: `${tagPrefix}10以内减法`,
        prompt: `原来 ${a} 个，吃掉 ${b} 个，还剩几个？`,
        bigDisplay: `${a} - ${b} = ?`,
        visual: { type: 'takeaway', a, b },
        mathAnim: { type: 'frog_line', start: a, delta: -b, end: ans, min: 0, max: 10 },
        speakText: `${a} 减 ${b} 等于几？`,
        speakLang: 'zh-CN',
        hint: `数一数没划掉的还剩几个`,
        options: uniqueChoices(ans, [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 0 && n <= 10), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
        answer: String(ans),
        topicLabel: '数学·6~10加减法',
      };
    }

    if (unitId === 'math_1a_u3') {
      const s = pick(data.MATH_SHAPES_3D, rng);
      return {
        id: nextId('m_s3d'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'shape3d',
        tag: `${tagPrefix}立体图形`,
        prompt: '这个立体图形叫什么名字？',
        bigDisplay: '',
        visual: { type: 'shape3d', shapeId: s.id },
        mathAnim: { type: 'shape_demo', dim: '3d', shapeId: s.id, name: s.name, feature: s.hint, rollable: s.rollable },
        speakText: '这个立体图形叫什么名字？',
        speakLang: 'zh-CN',
        hint: s.hint,
        options: shuffle(data.MATH_SHAPES_3D, rng).map((x) => ({ value: x.name, label: x.name })),
        answer: s.name,
        topicLabel: '数学·认识立体图形',
      };
    }

    if (unitId === 'math_1a_u4') {
      if (rng() < 0.32) {
        const ones = 1 + Math.floor(rng() * 9);
        const ans = 10 + ones;
        return {
          id: nextId('m_10add'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'ten_plus',
          tag: `${tagPrefix}十加几`,
          prompt: `1 个十和 ${ones} 个一合起来是多少？`,
          bigDisplay: `10 + ${ones} = ?`,
          visual: { type: 'placevalue', tens: 1, ones },
          mathAnim: { type: 'abacus_carry', tens: 1, ones, carry: false, resultTens: 1, resultOnes: ones },
          speakText: `10 加 ${ones} 等于几？`,
          speakLang: 'zh-CN',
          hint: `十位是 1，个位是 ${ones}，合起来就是 ${ans}`,
          options: uniqueChoices(ans, [ans - 1, ans + 1, ans + 2, ones * 10].filter((n) => n >= 10 && n <= 20), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·11~20数位认识',
        };
      }
      const num = 11 + Math.floor(rng() * 10);
      const tens = Math.floor(num / 10);
      const ones = num % 10;
      const pool = [num - 2, num - 1, num + 1, num + 2, ones * 10 + tens].filter((n) => n >= 10 && n <= 20);
      return {
        id: nextId('m_pv20'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'placevalue',
        tag: `${tagPrefix}十位与个位`,
        prompt: `数位小计数器表示的数字是？`,
        bigDisplay: `${tens} 个十 + ${ones} 个一`,
        visual: { type: 'placevalue', tens, ones },
        mathAnim: { type: 'abacus_carry', tens, ones, carry: false, resultTens: tens, resultOnes: ones },
        speakText: `${tens} 个十和 ${ones} 个一合起来是多少？`,
        speakLang: 'zh-CN',
        hint: `十位上是 ${tens}，个位上是 ${ones}，合起来就是 ${num}`,
        options: uniqueChoices(num, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
        answer: String(num),
        topicLabel: '数学·11~20数位认识',
      };
    }

    if (unitId === 'math_1a_u5') {
      const a = 6 + Math.floor(rng() * 4); // 6..9
      const need = 10 - a;
      const b = need + 1 + Math.floor(rng() * (9 - need));
      const ans = a + b;
      const rest = b - need;
      return {
        id: nextId('m_make10'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'make10',
        tag: `${tagPrefix}黄金凑十笼`,
        prompt: '点右边🍓把蒸笼凑满 10，或看「💡 动画讲一讲」选得数：',
        bigDisplay: `${a} + ${b} = ?`,
        visual: { type: 'make10', a, b, need, rest },
        mathAnim: { type: 'make10', a, b, need, rest, ans },
        speakText: `${a} 加 ${b} 等于几？先把 ${a} 凑成 10`,
        speakLang: 'zh-CN',
        hint: `${a} 凑 ${need} 成 10，右边剩 ${rest}，10 + ${rest} = ${ans}`,
        options: uniqueChoices(ans, [ans - 2, ans - 1, ans + 1, ans + 2, 10].filter((n) => n >= 10 && n <= 20), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
        answer: String(ans),
        topicLabel: '数学·20以内凑十法',
      };
    }

    if (unitId === 'math_1b_u1') {
      const s = pick(data.MATH_SHAPES_2D, rng);
      const choices = shuffle([s, ...shuffle(data.MATH_SHAPES_2D.filter((x) => x.id !== s.id), rng).slice(0, 3)], rng);
      return {
        id: nextId('m_s2d'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'shape2d',
        tag: `${tagPrefix}平面图形`,
        prompt: '这个平面图形叫什么名字？',
        bigDisplay: '',
        visual: { type: 'shape2d', shapeId: s.id },
        mathAnim: { type: 'shape_demo', dim: '2d', shapeId: s.id, name: s.name, feature: s.hint, rollable: s.rollable },
        speakText: '这个平面图形叫什么名字？',
        speakLang: 'zh-CN',
        hint: s.hint,
        options: choices.map((x) => ({ value: x.name, label: x.name })),
        answer: s.name,
        topicLabel: '数学·认识平面图形',
      };
    }

    if (unitId === 'math_1b_u2') {
      const a = 11 + Math.floor(rng() * 8); // 11..18
      const b = (a - 10) + 1 + Math.floor(rng() * Math.max(1, 9 - (a - 10)));
      const ans = a - b;
      const useFrog = rng() < 0.28;
      return {
        id: nextId('m_sub20'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'sub20',
        tag: `${tagPrefix}破十法减法`,
        prompt: `用破十法算一算还剩几个点心？`,
        bigDisplay: `${a} - ${b} = ?`,
        visual: { type: 'takeaway', a, b },
        mathAnim: useFrog
          ? { type: 'frog_line', start: a, delta: -b, end: ans, min: 0, max: 20 }
          : { type: 'break10', a, b, tenLeft: 10 - b, ones: a - 10, ans },
        speakText: `${a} 减 ${b} 等于几？`,
        speakLang: 'zh-CN',
        hint: `破十法：把 ${a} 分成 10 和 ${a - 10}，先算 10 - ${b} = ${10 - b}，再加上 ${a - 10} = ${ans}！`,
        options: uniqueChoices(ans, [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 1 && n <= 15), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
        answer: String(ans),
        topicLabel: '数学·20以内退位减法',
      };
    }

    if (unitId === 'math_1b_u3') {
      const r = rng();
      if (r < 0.45) {
        const tens = 2 + Math.floor(rng() * 8);
        const ones = 1 + Math.floor(rng() * 9);
        const num = tens * 10 + ones;
        const pool = [ones * 10 + tens, num + 10, num - 10, num + 1, num - 1, num + 2, num - 2].filter((n) => n >= 10 && n <= 99);
        return {
          id: nextId('m_pv100'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'placevalue',
          tag: `${tagPrefix}100以内数位`,
          prompt: '看计数器，它表示哪个两位数？',
          bigDisplay: `${tens} 个十 + ${ones} 个一`,
          visual: { type: 'placevalue', tens, ones },
          mathAnim: { type: 'abacus_carry', tens, ones, carry: false, resultTens: tens, resultOnes: ones },
          speakText: `${tens} 个十和 ${ones} 个一是多少？`,
          speakLang: 'zh-CN',
          hint: `十位写 ${tens}，个位写 ${ones}，读作 ${num}`,
          options: uniqueChoices(num, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(num),
          topicLabel: '数学·100以内数的认识',
        };
      }
      if (r < 0.72) {
        const mid = 21 + Math.floor(rng() * 68);
        const askNext = rng() < 0.5;
        const ans = askNext ? mid + 1 : mid - 1;
        return {
          id: nextId('m_nei100'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'neighbor100',
          tag: `${tagPrefix}相邻数`,
          prompt: `${mid} ${askNext ? '后面紧挨着' : '前面紧挨着'}哪个数？`,
          bigDisplay: askNext ? `${mid} → ?` : `? ← ${mid}`,
          mathAnim: { type: 'frog_line', start: mid, delta: askNext ? 1 : -1, end: ans, min: mid - 4, max: mid + 4 },
          speakText: `${mid} ${askNext ? '后面' : '前面'}相邻的数是几？`,
          speakLang: 'zh-CN',
          hint: `相邻数就是相差 1：${mid - 1}、${mid}、${mid + 1}`,
          options: uniqueChoices(ans, [mid - 2, mid - 1, mid + 1, mid + 2, mid + 10], 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·100以内数的认识',
        };
      }
      const left = 12 + Math.floor(rng() * 85);
      const right = rng() < 0.2 ? left : 12 + Math.floor(rng() * 85);
      const ans = left > right ? '>' : left < right ? '<' : '=';
      return {
        id: nextId('m_cmp100'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'compare',
        tag: `${tagPrefix}鳄鱼比大小`,
        prompt: '先比十位，再比个位：',
        bigDisplay: `${left} ○ ${right}`,
        visual: { type: 'compare', left, right },
        mathAnim: { type: 'frog_line', start: left, delta: right - left, end: right, min: 0, max: 100 },
        speakText: `${left} 和 ${right} 比大小`,
        speakLang: 'zh-CN',
        hint: '两位数比大小，先看十位谁更大！',
        options: [
          { value: '>', label: '> 大于' },
          { value: '<', label: '< 小于' },
          { value: '=', label: '= 等于' },
        ],
        answer: ans,
        topicLabel: '数学·100以内比大小',
      };
    }

    if (unitId === 'math_1b_u4') {
      const modeRoll = rng();
      if (modeRoll < 0.35) {
        const op = rng() < 0.5 ? '+' : '-';
        const a = op === '-' ? (3 + Math.floor(rng() * 6)) * 10 : (2 + Math.floor(rng() * 5)) * 10;
        const maxB = op === '-' ? Math.min(3, a / 10 - 1) : Math.min(3, 9 - a / 10);
        const b = (1 + Math.floor(rng() * Math.max(1, maxB))) * 10;
        const ans = op === '+' ? a + b : a - b;
        const pool = [ans - 10, ans + 10, ans - 20, ans + 20].filter((n) => n >= 0 && n <= 99);
        return {
          id: nextId('m_t100'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'mental100',
          tag: `${tagPrefix}整十口算`,
          prompt: '十位直接相加减：',
          bigDisplay: `${a} ${op} ${b} = ?`,
          mathAnim: { type: 'frog_line', start: a, delta: op === '+' ? b : -b, end: ans, min: 0, max: 100 },
          speakText: `${a} ${op === '+' ? '加' : '减'} ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `${a / 10} 个十 ${op === '+' ? '加' : '减'} ${b / 10} 个十 = ${ans / 10} 个十`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·100以内口算',
        };
      }
      // Include carry-over example on abacus_carry!
      const tens = 2 + Math.floor(rng() * 5);
      const ones = 5 + Math.floor(rng() * 4);
      const b = 10 - ones + Math.floor(rng() * 3); // triggers carry!
      const ans = tens * 10 + ones + b;
      const pool = [ans - 10, ans + 10, ans - 1, ans + 1, ans - 2, ans + 2].filter((n) => n >= 10 && n <= 99);
      return {
        id: nextId('m_c100'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'mental100_carry',
        tag: `${tagPrefix}满十进一口算`,
        prompt: '个位满十向十位进 1：',
        bigDisplay: `${tens * 10 + ones} + ${b} = ?`,
        mathAnim: {
          type: 'abacus_carry',
          tens,
          ones,
          addOnes: b,
          carry: true,
          resultTens: Math.floor(ans / 10),
          resultOnes: ans % 10,
        },
        speakText: `${tens * 10 + ones} 加 ${b} 等于几？`,
        speakLang: 'zh-CN',
        hint: `个位 ${ones} + ${b} = ${ones + b}，满 10 进 1 到十位，得 ${ans}！`,
        options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
        answer: String(ans),
        topicLabel: '数学·100以内进位口算',
      };
    }

    if (unitId === 'math_1b_u5') {
      const op = rng() < 0.58 ? '+' : '-';
      const doCarry = op === '+' && rng() < 0.45;
      const t1 = 2 + Math.floor(rng() * 4); // 2..5
      const t2 = 1 + Math.floor(rng() * (op === '+' ? 3 : t1 - 1));
      const o1 = op === '+' ? (doCarry ? 5 + Math.floor(rng() * 4) : 2 + Math.floor(rng() * 5)) : 4 + Math.floor(rng() * 5);
      const o2 = op === '+'
        ? (doCarry ? (10 - o1) + Math.floor(rng() * Math.min(3, o1 - 4)) : 1 + Math.floor(rng() * Math.max(1, 9 - o1)))
        : 1 + Math.floor(rng() * o1);
      const a = t1 * 10 + o1;
      const b = t2 * 10 + o2;
      const ans = op === '+' ? a + b : a - b;
      const pool = [ans + 10, ans - 10, ans + 1, ans - 1, ans + 2].filter((n) => n >= 10 && n <= 99);
      const isCarry = op === '+' && o1 + o2 >= 10;
      return {
        id: nextId('m_col100'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'column100',
        tag: `${tagPrefix}${isCarry ? '竖式进位算' : '竖式对齐算'}`,
        prompt: isCarry ? '个位满十向十位进 1，竖式对齐算：' : '相同数位对齐，先算个位再算十位：',
        bigDisplay: `${a} ${op} ${b} = ?`,
        visual: { type: 'column', a, b, op },
        mathAnim: op === '+'
          ? { type: 'abacus_carry', tens: t1, ones: o1, addTens: t2, addOnes: o2, carry: isCarry, resultTens: Math.floor(ans / 10), resultOnes: ans % 10 }
          : { type: 'bonds', total: a, left: b, right: ans, mode: 'split' },
        speakText: `${a} ${op === '+' ? '加' : '减'} ${b} 等于几？`,
        speakLang: 'zh-CN',
        hint: isCarry
          ? `个位 ${o1} + ${o2} = ${o1 + o2}（写 ${o1 + o2 - 10} 进 1）；十位 ${t1} + ${t2} + 1 = ${Math.floor(ans / 10)}`
          : `个位：${o1} ${op} ${o2} = ${op === '+' ? o1 + o2 : o1 - o2}；十位：${t1} ${op} ${t2} = ${op === '+' ? t1 + t2 : t1 - t2}`,
        options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
        answer: String(ans),
        topicLabel: '数学·100以内笔算',
      };
    }

    if (unitId === 'math_1b_u6') {
      if (rng() < 0.35) {
        const item1 = pick(data.MATH_SHOP_ITEMS, rng);
        const item2 = pick(data.MATH_SHOP_ITEMS.filter((x) => x.name !== item1.name), rng);
        const ans = item1.price + item2.price;
        const pool = [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 2 && n <= 30);
        return {
          id: nextId('m_shop_sum'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'shop_sum',
          tag: `${tagPrefix}买两样算总价`,
          prompt: `买「${item1.name}」${item1.price}元和「${item2.name}」${item2.price}元，一共多少钱？`,
          bigDisplay: `${item1.price}元 + ${item2.price}元 = ?`,
          mathAnim: { type: 'shop_change', mode: 'sum', itemName: item1.name, emoji: item1.emoji, price: item1.price, item2, ans },
          speakText: `买${item1.name}${item1.price}元和${item2.name}${item2.price}元，一共多少元？`,
          speakLang: 'zh-CN',
          hint: `两样合起来用加法：${item1.price} + ${item2.price} = ${ans} 元！`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: `${n} 元` })),
          answer: String(ans),
          topicLabel: '数学·人民币购物合算',
        };
      }
      const affordable = data.MATH_SHOP_ITEMS.filter((x) => x.price <= 11);
      const item = pick(affordable.length ? affordable : data.MATH_SHOP_ITEMS, rng);
      const pay = item.price <= 5 ? pick([5, 10], rng) : item.price <= 10 ? pick([10, 20], rng) : 20;
      const ans = pay - item.price;
      const pool = [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3, item.price].filter((n) => n >= 0 && n <= 20);
      return {
        id: nextId('m_shop'),
        subject: 'math',
        unitId,
        unitCode: unitMeta.code,
        kind: 'shop',
        tag: `${tagPrefix}欢乐购物街`,
        prompt: `买一份「${item.name}」${item.price}元，付给老板 ${pay}元，应找回多少元？`,
        bigDisplay: `${pay}元 - ${item.price}元 = ?`,
        visual: { type: 'shop', item, pay },
        mathAnim: { type: 'shop_change', mode: 'change', itemName: item.name, emoji: item.emoji, price: item.price, pay, change: ans },
        speakText: `买一份${item.name}${item.price}元，付了${pay}元，应该找回多少钱？`,
        speakLang: 'zh-CN',
        hint: `用付的 ${pay} 元减去价格 ${item.price} 元，就是找回的 ${ans} 元！`,
        options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: `${n} 元` })),
        answer: String(ans),
        topicLabel: '数学·人民币购物找零',
      };
    }

    // math_extra_clock
    const hour = 1 + Math.floor(rng() * 12);
    const half = rng() < 0.5;
    const minute = half ? 30 : 0;
    const fmt = (h, m) => (m === 30 ? `${h}时半` : `${h}时`);
    const ans = fmt(hour, minute);
    const alt1 = hour === 12 ? 1 : hour + 1;
    const alt2 = hour === 1 ? 12 : hour - 1;
    return {
      id: nextId('m_clk'),
      subject: 'math',
      unitId,
      unitCode: unitMeta ? unitMeta.code : '拓展',
      kind: 'clock',
      tag: `${tagPrefix}珠江小钟表`,
      prompt: '看一看时针和分针，现在是几点？',
      bigDisplay: '',
      visual: { type: 'clock', hour, minute },
      mathAnim: hour === 12
        ? { type: 'frog_line', start: 12, delta: -1, end: 11, min: 1, max: 12 }
        : { type: 'frog_line', start: hour, delta: 1, end: hour + 1, min: 1, max: 12 },
      speakText: '现在钟表上是几点？',
      speakLang: 'zh-CN',
      hint: half ? '分针指着 6 就是半点，看时针刚过几！' : '分针指着 12 就是整点，时针指几就是几时！',
      options: uniqueChoices(ans, [fmt(hour, half ? 0 : 30), fmt(alt1, minute), fmt(alt2, minute), fmt(alt1, half ? 0 : 30)], 4, rng).map((v) => ({ value: v, label: v })),
      answer: ans,
      topicLabel: '数学·认识钟表（拓展）',
    };
  }

  // ==================== 英语强化出题（听音/对话/缺字母/口语/四线三格） ====================
  function makeEnWordBalloon(unitId, pack, unitMeta, usedKeys, mode) {
    const words = pack.words;
    const fresh = words.filter((w) => !usedKeys.has(`en_w_${unitId}_${w.en}_${mode}`));
    const item = pick(fresh.length ? fresh : words, rng);
    usedKeys.add(`en_w_${unitId}_${item.en}_${mode}`);

    const sameUnitOthers = words.filter((w) => w.en !== item.en);
    let distractors = shuffle(sameUnitOthers, rng).slice(0, 3);
    if (distractors.length < 3) {
      const allOthers = Object.values(data.EN_UNIT_DATA)
        .flatMap((u) => u.words)
        .filter((w) => w.en !== item.en && !distractors.some((d) => d.en === w.en));
      distractors = distractors.concat(shuffle(allOthers, rng).slice(0, 3 - distractors.length));
    }
    const choices = shuffle([item, ...distractors], rng);
    const tagPrefix = unitMeta ? `${unitMeta.code} · ` : '';

    if (mode === 'listen') {
      return {
        id: nextId('en_lis'),
        subject: 'en',
        unitId,
        unitCode: unitMeta.code,
        kind: 'en_listen_pick',
        tag: `${tagPrefix}听力雷达`,
        prompt: '👂 点击小喇叭听英语发音，选出听到的单词意思：',
        bigDisplay: '🎧 Listen!',
        colorSwatch: null,
        emoji: '🔊',
        speakText: item.en,
        speakLang: 'en-US',
        hint: `刚读出的单词是 "${item.en}"（${item.zh}）`,
        explain: `刚才听到的是 "${item.en}"，它的意思是「${item.zh}」${item.emoji || ''}`,
        options: choices.map((c) => ({ value: c.zh, label: `${c.emoji} ${c.zh}`, swatch: c.color || null })),
        answer: item.zh,
        topicLabel: `英语·${unitMeta.code} 听力`,
      };
    }
    if (mode === 'zh') {
      return {
        id: nextId('en_l2z'),
        subject: 'en',
        unitId,
        unitCode: unitMeta.code,
        kind: 'en_balloon_zh',
        tag: `${tagPrefix}${unitMeta.title}`,
        prompt: '听声音/看单词，戳中正确气球：',
        bigDisplay: item.en,
        colorSwatch: null, // 防剧透
        emoji: '🎈',
        speakText: item.en,
        speakLang: 'en-US',
        hint: `点小喇叭再听一遍 "${item.en}" 的发音哦`,
        explain: `"${item.en}" 就是「${item.zh}」${item.emoji || ''}，听发音认准它`,
        options: choices.map((c) => ({ value: c.zh, label: `${c.emoji} ${c.zh}`, swatch: c.color || null })),
        answer: item.zh,
        topicLabel: `英语·${unitMeta.code}「${item.en}」`,
      };
    }
    return {
      id: nextId('en_z2e'),
      subject: 'en',
      unitId,
      unitCode: unitMeta.code,
      kind: 'en_balloon_en',
      tag: `${tagPrefix}${unitMeta.title}`,
      prompt: `「${item.zh}」用英语怎么说？戳对气球！`,
      bigDisplay: item.zh,
      colorSwatch: item.color || null,
      emoji: item.emoji,
      speakText: item.en,
      speakLang: 'en-US',
      hint: '听小喇叭发音，选出正确英语单词！',
      explain: `「${item.zh}」用英语说 "${item.en}"，${item.emoji || ''}先读准发音再认字母`,
      options: choices.map((c) => ({ value: c.en, label: c.en, swatch: null })), // 防剧透
      answer: item.en,
      topicLabel: `英语·${unitMeta.code}「${item.en}」`,
    };
  }

  function makeEnMissingLetter(unitId, pack, unitMeta, usedKeys) {
    const eligible = pack.words.filter((w) => /^[a-z]{3,}$/i.test(w.en));
    if (!eligible.length) return makeEnWordBalloon(unitId, pack, unitMeta, usedKeys, 'en');
    const fresh = eligible.filter((w) => !usedKeys.has(`en_ml_${w.en}`));
    const item = pick(fresh.length ? fresh : eligible, rng);
    usedKeys.add(`en_ml_${item.en}`);
    const word = item.en.toLowerCase();
    const idx = 1 + Math.floor(rng() * (word.length - 1));
    const missing = word[idx];
    const masked = word.split('').map((ch, i) => (i === idx ? '_' : ch)).join(' ');
    const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('').filter((l) => l !== missing);
    const opts = shuffle([missing, ...shuffle(alphabet, rng).slice(0, 3)], rng);
    return {
      id: nextId('en_ml'),
      subject: 'en',
      unitId,
      unitCode: unitMeta.code,
      kind: 'en_missing_letter',
      tag: `${unitMeta.code} · 补全字母`,
      prompt: `帮「${item.zh} ${item.emoji}」补全缺少的字母：`,
      bigDisplay: masked,
      emoji: item.emoji,
      speakText: word,
      speakLang: 'en-US',
      hint: `完整拼写是 ${word}（${item.zh}）`,
      options: opts.map((l) => ({ value: l, label: l })),
      answer: missing,
      topicLabel: `英语·${unitMeta.code} 拼写`,
    };
  }

  function makeEnSpeak(unitId, pack, unitMeta, usedKeys) {
    const targets = [
      ...pack.words.map((w) => ({ target: w.en, zh: w.zh, emoji: w.emoji })),
      ...(pack.phrases || []).map((p) => ({ target: p.en, zh: p.sit.replace(/[？?]/g, ''), emoji: p.emoji })),
    ];
    const fresh = targets.filter((t) => !usedKeys.has(`en_sp_${t.target}`));
    const item = pick(fresh.length ? fresh : targets, rng);
    usedKeys.add(`en_sp_${item.target}`);
    return {
      id: nextId('en_sp'),
      subject: 'en',
      unitId,
      unitCode: unitMeta.code,
      kind: 'en_speak',
      interactive: true,
      tag: `${unitMeta.code} · 口语跟读`,
      prompt: '听范读，然后大声跟读出来吧！',
      bigDisplay: '',
      speakItem: item,
      speakText: item.target,
      speakLang: 'en-US',
      hint: `大声朗读 “${item.target}”！（${item.zh}）`,
      options: [{ value: '__PASS__', label: '完成跟读' }],
      answer: '__PASS__',
      topicLabel: `英语·${unitMeta.code} 口语跟读`,
    };
  }

  function makeEnTrace(unitId, pack, unitMeta, usedKeys) {
    const pool = (pack.trace && pack.trace.length) ? pack.trace : pack.words.slice(0, 4).map((w) => w.en);
    const fresh = pool.filter((t) => !usedKeys.has(`en_tr_${t}`));
    const target = pick(fresh.length ? fresh : pool, rng);
    usedKeys.add(`en_tr_${target}`);
    const wordMeta = pack.words.find((w) => w.en.toLowerCase() === target.toLowerCase());
    return {
      id: nextId('en_tr'),
      subject: 'en',
      unitId,
      unitCode: unitMeta.code,
      kind: 'en_trace',
      interactive: true,
      tag: `${unitMeta.code} · 四线三格`,
      prompt: `在四线三格上整齐写出「${target}」${wordMeta ? `（${wordMeta.zh}）` : ''}：`,
      bigDisplay: '',
      trace: {
        mode: 'fourline',
        target,
        zh: wordMeta ? wordMeta.zh : '字母大小写练习',
        tip: '注意字母顶线与第三条红基线对齐哦！',
      },
      speakText: target,
      speakLang: 'en-US',
      hint: `仔细看四线三格上下边界，写出「${target}」`,
      options: [{ value: '__PASS__', label: '写好啦！' }],
      answer: '__PASS__',
      topicLabel: `英语·${unitMeta.code} 书写`,
    };
  }

  function makeEnForUnit(unitId, usedKeys, slotIdx) {
    const unitMeta = unitById(data, unitId);
    const pack = data.EN_UNIT_DATA[unitId];
    if (!pack) return makeEnForUnit('en_1a_u4', usedKeys, slotIdx);
    const tagPrefix = unitMeta ? `${unitMeta.code} · ` : '';

    // Structured variety in reinforced unit runs
    if (slotIdx === 2) return makeEnWordBalloon(unitId, pack, unitMeta, usedKeys, 'listen');
    if (slotIdx === 4) return makeEnMissingLetter(unitId, pack, unitMeta, usedKeys);
    if (slotIdx === 6) return makeEnSpeak(unitId, pack, unitMeta, usedKeys);
    if (slotIdx === 8) return makeEnTrace(unitId, pack, unitMeta, usedKeys);
    if (slotIdx === 11) return makeEnSpeak(unitId, pack, unitMeta, usedKeys);
    if (slotIdx === 13) return makeEnTrace(unitId, pack, unitMeta, usedKeys);

    // Room prepositions feature (en_1b_u3)
    if (pack.prepositions && pack.prepositions.length && rng() < 0.45) {
      const fresh = pack.prepositions.filter((p) => !usedKeys.has(`en_prep_${p.prep}`));
      const item = pick(fresh.length ? fresh : pack.prepositions, rng);
      usedKeys.add(`en_prep_${item.prep}`);
      return {
        id: nextId('en_prep'),
        subject: 'en',
        unitId,
        unitCode: unitMeta.code,
        kind: 'en_prep',
        tag: `${tagPrefix}房间捉迷藏`,
        prompt: item.prompt,
        bigDisplay: '',
        visual: { type: 'room_prep', scene: item.scene },
        speakText: item.prompt.replace('___', item.prep),
        speakLang: 'en-US',
        hint: item.hint,
        options: shuffle(pack.prepositions, rng).map((p) => ({ value: p.prep, label: p.prep })),
        answer: item.prep,
        topicLabel: `英语·${unitMeta.code} 方位介词`,
      };
    }

    // Dialogues
    if (pack.dialogues && pack.dialogues.length && rng() < 0.35) {
      const fresh = pack.dialogues.filter((d) => !usedKeys.has(`en_dg_${d.ans}`));
      const item = pick(fresh.length ? fresh : pack.dialogues, rng);
      usedKeys.add(`en_dg_${item.ans}`);
      return {
        id: nextId('en_dg'),
        subject: 'en',
        unitId,
        unitCode: unitMeta.code,
        kind: 'en_dialogue',
        tag: `${tagPrefix}情景对话`,
        prompt: item.prompt,
        bigDisplay: '',
        emoji: item.emoji,
        speakText: item.speak || item.ans,
        speakLang: 'en-US',
        hint: item.hint,
        options: shuffle(item.opts, rng).map((o) => ({ value: o, label: o })),
        answer: item.ans,
        topicLabel: `英语·${unitMeta.code} 对话`,
      };
    }

    // Phrases
    if (pack.phrases && pack.phrases.length && rng() < 0.3) {
      const fresh = pack.phrases.filter((p) => !usedKeys.has(`en_ph_${p.en}`));
      const item = pick(fresh.length ? fresh : pack.phrases, rng);
      usedKeys.add(`en_ph_${item.en}`);
      return {
        id: nextId('en_ph'),
        subject: 'en',
        unitId,
        unitCode: unitMeta.code,
        kind: 'en_phrase',
        tag: `${tagPrefix}口语情境`,
        prompt: item.sit,
        bigDisplay: '',
        emoji: item.emoji,
        speakText: item.en,
        speakLang: 'en-US',
        hint: item.hint,
        options: shuffle(item.opts, rng).map((o) => ({ value: o, label: o })),
        answer: item.ans,
        topicLabel: `英语·${unitMeta.code} 口语`,
      };
    }

    return makeEnWordBalloon(unitId, pack, unitMeta, usedKeys, rng() < 0.5 ? 'zh' : 'en');
  }

  function pickUnitsPool(mode, semester) {
    return data.UNITS.filter((u) => {
      if (u.id === 'math_extra_clock' && mode === 'mix') return false;
      const matchSubj = mode === 'mix' ? true : u.subject === mode;
      const matchSem = semester === 'all' ? true : u.semester === semester;
      return matchSubj && matchSem;
    });
  }

  function makeQuestionForUnit(unitId, usedKeys, idx, fallbackSubject) {
    const meta = unitById(data, unitId);
    const subj = meta ? meta.subject : fallbackSubject;
    if (subj === 'cn') return makeCnUnitChoice(unitId, usedKeys);
    if (subj === 'math') return makeMathForUnit(unitId, usedKeys);
    return makeEnForUnit(unitId, usedKeys, idx);
  }

  // 答错后：同知识点（同单元、语文优先同 tag）换一道新题插入 deck 指定位置。
  // 返回 null 表示无法出同类题（调用方自行兜底）。
  function buildRetryVariant(q, insertAt, idPrefix) {
    const usedKeys = activeRun.usedKeys instanceof Set ? activeRun.usedKeys : (activeRun.usedKeys = new Set());
    const mission = activeRun.mission;
    let unitId = q.unitId || null;
    if (!unitId && mission && Array.isArray(mission.scopeUnitIds) && mission.scopeUnitIds.length) {
      unitId = pick(mission.scopeUnitIds, rng);
    }
    if (!unitId) return null;
    const meta = unitById(data, unitId);
    const subj = meta ? meta.subject : q.subject;
    let variant = null;
    if (subj === 'cn') variant = makeCnUnitChoice(unitId, usedKeys, q.bankTag || null, q.bankKey || null);
    else if (subj === 'math') variant = makeMathForUnit(unitId, usedKeys);
    else {
      // 重考题保持可点选：英语用气球选择题，避免插入口语跟读打断考核
      const enPack = data.EN_UNIT_DATA && data.EN_UNIT_DATA[unitId];
      variant = enPack
        ? makeEnWordBalloon(unitId, enPack, meta, usedKeys, rng() < 0.5 ? 'zh' : 'en')
        : makeEnForUnit(unitId, usedKeys, activeRun.index);
    }
    // 必须是可点选的选择题（≥2 个选项）才作为重考题，保证与 UI「同类暗号」承诺一致
    if (!variant || !Array.isArray(variant.options) || variant.options.length < 2) return null;
    const retryQ = Object.assign({}, clone(variant), {
      id: nextId(idPrefix),
      isRetry: true,
      beatId: q.beatId,
      slotId: q.slotId,
      options: shuffle(variant.options, rng),
    });
    activeRun.deck.splice(Math.min(activeRun.deck.length, insertAt), 0, retryQ);
    return retryQ;
  }

  // 主线/支线考核答错后：同知识点换一道新题，紧跟着重考直到答对
  function makeMissionRetryQuestion(q) {
    return buildRetryVariant(q, activeRun.index + 1, 'mretry');
  }

  function buildDeck(mode, semester, unitId, length, allowCustomLength = false, mission = null, usedKeysArg = null) {
    const numLen = Number(length);
    const total = allowCustomLength && numLen >= 1 && numLen <= 20
      ? Math.round(numLen)
      : ([8, 12, 16].includes(numLen) ? numLen : (progress.practiceLength || 12));
    const usedKeys = usedKeysArg || new Set();

    // 节拍章考：题目只从每个节拍的绑定单元里出，每槽位一个 slotId（答错重考直到答对）
    if (mission && Array.isArray(mission.beats) && mission.beats.length) {
      const deck = [];
      for (const beat of mission.beats) {
        for (let i = 0; i < beat.questions; i++) {
          const beatUnit = beat.unitIds[i % beat.unitIds.length];
          const q = makeQuestionForUnit(beatUnit, usedKeys, deck.length, mode);
          if (!q) continue;
          q.beatId = beat.id;
          q.slotId = `${beat.id}-${i}`;
          deck.push(q);
        }
      }
      if (deck.length) return deck;
    }

    // 有单元白名单的任务（如第一章 Boss）：题目只从本章节拍单元里出；考核类带重考槽位，Boss 不带
    if (mission && Array.isArray(mission.scopeUnitIds) && mission.scopeUnitIds.length) {
      return Array.from({ length: total }, (_, idx) => {
        const q = makeQuestionForUnit(pick(mission.scopeUnitIds, rng), usedKeys, idx, mode);
        if (q && mission.type !== 'chapter_boss') q.slotId = `s${idx}`;
        return q;
      });
    }

    if (unitId) {
      const meta = unitById(data, unitId);
      if (!meta) throw new Error(`Unknown unitId: ${unitId}`);
      return Array.from({ length: total }, (_, idx) => {
        if (meta.subject === 'cn') return makeCnForUnit(unitId, usedKeys, idx);
        if (meta.subject === 'math') return makeMathForUnit(unitId, usedKeys);
        return makeEnForUnit(unitId, usedKeys, idx);
      });
    }

    const pool = pickUnitsPool(mode, semester);
    const subjects =
      mode === 'mix'
        ? Array.from({ length: total }, (_, i) => ['cn', 'math', 'en'][i % 3])
        : Array.from({ length: total }, () => mode);

    return subjects.map((subj, idx) => {
      const subUnits = pool.filter((u) => u.subject === subj);
      const chosen = pick(subUnits, rng);
      let q;
      if (subj === 'cn') q = makeCnForUnit(chosen.id, usedKeys, idx);
      else if (subj === 'math') q = makeMathForUnit(chosen.id, usedKeys);
      else q = makeEnForUnit(chosen.id, usedKeys, idx);
      // Avoid writing canvas trace inside quick campaign exams/side missions so flare elimination always applies cleanly
      if (allowCustomLength && q && q.interactive) {
        if (subj === 'cn') q = makeCnUnitChoice(chosen.id, usedKeys);
        else if (subj === 'en') {
          const enPack = data.EN_UNIT_DATA && data.EN_UNIT_DATA[chosen.id];
          if (enPack) q = makeEnWordBalloon(chosen.id, enPack, unitById(data, chosen.id), usedKeys, rng() < 0.5 ? 'zh' : 'en');
        }
      }
      // 主线章考/支线考：每题一个重考槽位，答错换同知识点新题直到答对
      if (mission && q && mission.type !== 'chapter_boss') q.slotId = `s${idx}`;
      return q;
    });
  }

  function unlockBadge(id, newly) {
    if (!progress.badges.includes(id)) {
      progress.badges.push(id);
      newly.push(id);
    }
  }

  function checkBadges(newly) {
    if (progress.totalAnswered >= 1) unlockBadge('first_star', newly);
    if (progress.bestStreak >= 3) unlockBadge('streak_3', newly);
    if (progress.bestStreak >= 5) unlockBadge('streak_5', newly);
    if (progress.bestStreak >= 8) unlockBadge('streak_8', newly);
    if (progress.bySubject.cn.correct >= 5) unlockBadge('cn_5', newly);
    if (progress.bySubject.cn.correct >= 15) unlockBadge('cn_15', newly);
    if (progress.bySubject.math.correct >= 5) unlockBadge('math_5', newly);
    if (progress.bySubject.math.correct >= 15) unlockBadge('math_15', newly);
    if (progress.bySubject.en.correct >= 5) unlockBadge('en_5', newly);
    if (progress.bySubject.en.correct >= 15) unlockBadge('en_15', newly);
  }

  function ensureToday() {
    const today = getTodayKey(nowFn());
    if (progress.today.date !== today) {
      progress.today = { date: today, answered: 0, correct: 0 };
    }
  }

  function recordWeakSpot(topicLabel, delta) {
    const idx = progress.weakSpots.findIndex((w) => w.topic === topicLabel);
    if (delta > 0) {
      if (idx >= 0) progress.weakSpots[idx].count += delta;
      else progress.weakSpots.unshift({ topic: topicLabel, count: delta });
      progress.weakSpots.sort((a, b) => b.count - a.count);
      progress.weakSpots = progress.weakSpots.slice(0, 8);
    } else if (idx >= 0) {
      progress.weakSpots[idx].count -= 1;
      if (progress.weakSpots[idx].count <= 0) progress.weakSpots.splice(idx, 1);
    }
  }

  function updateUnitStat(unitId, accuracy) {
    if (!unitId) return { stars: 0, isFirstClear: false };
    const cur = progress.unitStats[unitId] || { runs: 0, bestAccuracy: 0, stars: 0 };
    const stars = accuracy >= 100 ? 3 : accuracy >= 80 ? 2 : accuracy >= 60 ? 1 : 0;
    const isFirstClear = stars >= 1 && !progress.firstClearedUnits[unitId];
    if (isFirstClear) progress.firstClearedUnits[unitId] = true;
    progress.unitStats[unitId] = {
      runs: cur.runs + 1,
      bestAccuracy: Math.max(cur.bestAccuracy, accuracy),
      stars: Math.max(cur.stars, stars),
    };
    return { stars, isFirstClear };
  }

  function getUnitsFor(grade, semester, subject) {
    if (Number(grade) !== 1) return [];
    return data.UNITS.filter((u) => {
      const matchSem = !semester || semester === 'all' ? true : u.semester === semester;
      const matchSubj = !subject || subject === 'all' ? true : u.subject === subject;
      return matchSem && matchSubj;
    });
  }

  function getLessonFor(unitId) {
    const unit = unitById(data, unitId);
    if (!unit) return null;
    const bp = (data.LESSON_BLUEPRINTS && data.LESSON_BLUEPRINTS[unitId]) || {
      principle: { title: `${unit.title}核心原理`, visual: 'generic', summary: unit.desc, speak: unit.desc },
      method: { rule: '看懂原理，稳步闯关', steps: ['① 观察关键特征', '② 运用解题方法', '③ 大胆尝试练习！'], speak: unit.desc },
    };
    return { unit: clone(unit), principle: clone(bp.principle), method: clone(bp.method) };
  }

  function pickWeightedRarity(weights) {
    const total = weights.reduce((acc, item) => acc + item.weight, 0);
    let roll = rng() * total;
    for (const item of weights) {
      roll -= item.weight;
      if (roll <= 0) return item.rarity;
    }
    return weights[0].rarity;
  }

  function drawPack(seriesId, count) {
    const eco = data.BALANCE.economy;
    const cards = data.CARDS || [];
    const seriesCards = cards.filter((c) => c.series === seriesId);
    if (!seriesCards.length) return { ok: false, reason: 'invalid_series' };
    const drawCount = count === 5 ? 5 : 1;
    const cost = drawCount === 5 ? eco.fivePackCost : eco.singlePackCost;
    if (progress.coins < cost) return { ok: false, reason: 'insufficient_coins', needed: cost - progress.coins };

    progress.coins -= cost;
    const rarities = [];
    for (let i = 0; i < drawCount; i++) {
      rarities.push(pickWeightedRarity(eco.rarityWeights));
    }
    if (drawCount === 5 && !rarities.some((r) => r === 'SR' || r === 'SSR' || r === 'UR')) {
      rarities[rarities.length - 1] = pickWeightedRarity(eco.srPlusWeights);
    }

    const results = [];
    let totalRefund = 0;
    for (const rarity of rarities) {
      const pool = seriesCards.filter((c) => c.rarity === rarity);
      const card = pick(pool.length ? pool : seriesCards, rng);
      const prev = progress.cards[card.id] || 0;
      const isNew = prev === 0;
      progress.cards[card.id] = prev + 1;
      const refund = isNew ? 0 : (eco.dupRefund[card.rarity] || 10);
      if (refund > 0) {
        progress.coins += refund;
        totalRefund += refund;
      }
      results.push({
        card: clone(card),
        rarity: card.rarity,
        isNew,
        refund,
        countAfter: progress.cards[card.id],
      });
    }

    return {
      ok: true,
      seriesId,
      cost,
      drawCount,
      totalRefund,
      coinsAfter: progress.coins,
      uniqueOwned: Object.keys(progress.cards).filter((k) => progress.cards[k] > 0).length,
      results,
    };
  }

  // ==================== 公共动作 ====================
  function startRun(arg1, arg2) {
    let mode = 'mix';
    let semester = progress.semester || '1A';
    let unitId = null;
    let difficulty = progress.difficulty || 'normal';
    let length = progress.practiceLength || 12;
    let mission = null;

    if (arg1 && typeof arg1 === 'object') {
      if (arg1.mode) mode = arg1.mode;
      if (arg1.semester) semester = arg1.semester;
      if (arg1.unitId) unitId = arg1.unitId;
      if (arg1.difficulty) difficulty = arg1.difficulty;
      if (arg1.mission && typeof arg1.mission === 'object') mission = clone(arg1.mission);
      if (mission && mission.questionCount) length = Number(mission.questionCount);
      else if ([8, 12, 16].includes(Number(arg1.length))) length = Number(arg1.length);
    } else {
      if (arg1) mode = arg1;
      if (arg2) difficulty = arg2;
    }

    if (unitId) {
      const meta = unitById(data, unitId);
      if (meta) {
        mode = meta.subject;
        semester = meta.semester;
      }
    }
    if (!['mix', 'cn', 'math', 'en'].includes(mode)) mode = 'mix';
    if (!['1A', '1B', 'all'].includes(semester)) semester = '1A';
    // 任务自带学期/科目：主线与支线考核一律按任务定义抽题（一期全部锁一年级上册）
    if (mission && ['1A', '1B', 'all'].includes(mission.semester)) semester = mission.semester;
    if (!data.BALANCE.difficulties[difficulty]) difficulty = 'normal';

    let missionPerkNote = '';
    if (!mission) {
      progress.difficulty = difficulty;
      progress.semester = semester;
      progress.practiceLength = length;
    } else {
      const perkRes = applyMissionStartPerk(progress.campaign);
      progress.campaign = perkRes.campaign;
      missionPerkNote = perkRes.note;
      progress.campaign.activeMission = clone(mission);
    }

    const usedKeys = new Set();
    const deck = buildDeck(mode, semester, unitId, length, Boolean(mission), mission, usedKeys);
    activeRun = {
      id: nextId('run'),
      mode,
      semester,
      unitId,
      difficulty,
      targetLength: length,
      mission,
      missionPerkNote,
      bossDefeated: false,
      usedKeys,
      slotResults: {},
      slotAttempts: {},
      deck,
      index: 0,
      answered: 0,
      correct: 0,
      starsEarned: 0,
      streak: 0,
      maxStreak: 0,
      dimsum: [],
      newBadges: [],
      lastFeedback: null,
      startedAt: nowFn(),
      awaitingNext: false,
    };
    phase = 'playing';
    return getState();
  }

  function getCurrentQuestion() {
    if (!activeRun || phase === 'ready' || phase === 'settled') return null;
    return activeRun.deck[activeRun.index] || null;
  }

  function submitAnswer(value) {
    if (phase !== 'playing' || !activeRun) return { ok: false, reason: 'not_playing' };
    if (activeRun.awaitingNext) return { ok: false, reason: 'awaiting_next' };
    const q = getCurrentQuestion();
    if (!q) return { ok: false, reason: 'no_question' };

    const isCorrect = String(value) === String(q.answer);
    const isRetry = Boolean(q.isRetry);
    const newlyUnlocked = [];
    const diffCfg = data.BALANCE.difficulties[activeRun.difficulty] || data.BALANCE.difficulties.normal;

    ensureToday();
    progress.totalAnswered += 1;
    progress.today.answered += 1;
    progress.bySubject[q.subject].answered += 1;
    activeRun.answered += 1;

    if (isCorrect) {
      progress.totalCorrect += 1;
      progress.today.correct += 1;
      progress.bySubject[q.subject].correct += 1;
      activeRun.correct += 1;
      if (q.slotId) activeRun.slotResults[q.slotId] = true;
      activeRun.streak += 1;
      if (activeRun.streak > activeRun.maxStreak) activeRun.maxStreak = activeRun.streak;
      if (activeRun.streak > progress.bestStreak) progress.bestStreak = activeRun.streak;

      const bonus = activeRun.streak > 0 && activeRun.streak % diffCfg.comboBonusAt === 0 ? 1 : 0;
      const gained = diffCfg.starsPerCorrect + bonus;
      activeRun.starsEarned += gained;
      progress.totalStars += gained;

      const reward = pick(data.DIMSUM_REWARDS, rng);
      activeRun.dimsum.push(reward);
      recordWeakSpot(q.topicLabel, -1);
      checkBadges(newlyUnlocked);

      const praisePool = (activeRun.streak >= 3 && data.COMBO_PRAISE_WORDS && data.COMBO_PRAISE_WORDS.length)
        ? data.COMBO_PRAISE_WORDS
        : data.PRAISE_WORDS;

      // Campaign weapon & ammo combat math
      const shot = computeShotDamage(progress.campaign, activeRun.streak);
      if (shot.usedAmmo) {
        progress.campaign.ammo = Math.max(0, progress.campaign.ammo - 1);
      }
      let bossPhaseTriggered = false;
      if (activeRun.mission && activeRun.mission.type === 'chapter_boss') {
        if (shot.usedAmmo) activeRun.mission.ammoUsed = (activeRun.mission.ammoUsed || 0) + 1;
        const prevPhase = activeRun.mission.bossPhase || 1;
        const nextBossHp = Math.max(0, (activeRun.mission.bossHp ?? activeRun.mission.bossMaxHp ?? 100) - shot.damage);
        activeRun.mission.bossHp = nextBossHp;
        const nextPhase = getBossPhase(nextBossHp, activeRun.mission.bossMaxHp || 100);
        activeRun.mission.bossPhase = nextPhase;
        bossPhaseTriggered = prevPhase === 1 && nextPhase === 2;
        if (nextBossHp <= 0) activeRun.bossDefeated = true;
        progress.campaign.activeMission = clone(activeRun.mission);
      }

      activeRun.lastFeedback = {
        correct: true,
        chosen: String(value),
        answer: String(q.answer),
        starsGained: gained,
        comboBonus: bonus > 0,
        streak: activeRun.streak,
        praise: pick(praisePool, rng),
        reward,
        hint: q.hint,
        // 答对也带上词义对照/规律讲解，界面在合适情况下用它替代泛泛提示
        explain: q.explain,
        isRetry,
        newBadges: newlyUnlocked,
        shotDamage: shot.damage,
        usedAmmo: shot.usedAmmo,
        weaponName: shot.weaponName,
        bossPhaseTriggered,
      };
    } else {
      activeRun.streak = 0;
      recordWeakSpot(q.topicLabel, 1);
      if (q.slotId) activeRun.slotAttempts[q.slotId] = (activeRun.slotAttempts[q.slotId] || 0) + 1;
      let retryQueued = false;
      if (!isRetry && !activeRun.mission) {
        const insertAt = Math.min(activeRun.deck.length, activeRun.index + 1 + data.BALANCE.retryDelayQuestions);
        // 优先换一道同类新题（语文同 tag），练的是规律而不是同一道题的选项位置；出不了同类题才退回原题
        const variant = buildRetryVariant(q, insertAt, 'retry');
        if (!variant) {
          const retryQ = Object.assign({}, clone(q), {
            id: nextId('retry'),
            isRetry: true,
            options: shuffle(q.options, rng),
          });
          activeRun.deck.splice(insertAt, 0, retryQ);
        }
        retryQueued = true;
      } else if (activeRun.mission && activeRun.mission.type !== 'chapter_boss') {
        // 主线章考/支线考：答错零惩罚，同知识点换一道新题紧跟重考，直到答对
        retryQueued = Boolean(makeMissionRetryQuestion(q));
      }
      // 只有 Boss 战（或普通练习）答错会挨打；章考/支线答错不掉血不扣资源
      const isBoss = Boolean(activeRun.mission && activeRun.mission.type === 'chapter_boss');
      let incoming = { campaign: progress.campaign, hpLost: 0, shieldBlocked: false };
      if (!activeRun.mission || isBoss) {
        incoming = computeIncomingDamage(progress.campaign, isBoss);
        progress.campaign = incoming.campaign;
      }

      checkBadges(newlyUnlocked);
      const encPool = (data.ENCOURAGE_WORDS && data.ENCOURAGE_WORDS.length)
        ? data.ENCOURAGE_WORDS
        : ['护盾稳稳挡住了！'];
      const attemptCount = (q.slotId && activeRun.slotAttempts[q.slotId]) || 1;
      // 分级讲解：首错直接讲「为什么」（q.explain 真实规律，缺则退回 hint）；同一知识点再错，
      // 在规律后面追加一句「再记一遍 + 答案」的加强复述，讲解只增不减。
      const why = q.explain || q.hint || '';
      const explain = attemptCount >= 2
        ? `${why} 再记一遍：答案是「${q.answer}」，看清这条规律，下次同类暗号就选它！`
        : why;
      activeRun.lastFeedback = {
        correct: false,
        chosen: String(value),
        answer: String(q.answer),
        starsGained: 0,
        comboBonus: false,
        streak: 0,
        praise: pick(encPool, rng),
        reward: null,
        hint: q.hint,
        explain,
        retryQueued,
        isRetry,
        newBadges: newlyUnlocked,
        hpLost: incoming.hpLost,
        shieldBlocked: incoming.shieldBlocked,
      };
    }

    for (const b of newlyUnlocked) {
      if (!activeRun.newBadges.includes(b)) activeRun.newBadges.push(b);
    }

    activeRun.awaitingNext = true;
    return { ok: true, feedback: clone(activeRun.lastFeedback), state: getState() };
  }

  function nextQuestion() {
    if (phase !== 'playing' || !activeRun || !activeRun.awaitingNext) return getState();
    activeRun.awaitingNext = false;
    activeRun.lastFeedback = null;
    activeRun.index += 1;

    const shouldSettle = activeRun.index >= activeRun.deck.length || Boolean(activeRun.bossDefeated);
    if (shouldSettle) {
      const newly = [];
      const accuracy = activeRun.answered > 0 ? Math.round((activeRun.correct / activeRun.answered) * 100) : 0;
      const shouldAwardRunBadges = !activeRun.mission || (activeRun.mission.type === 'chapter_boss' ? Boolean(activeRun.bossDefeated) : activeRun.correct >= activeRun.mission.requiredCorrect);
      if (shouldAwardRunBadges) {
        unlockBadge('first_run', newly);
        if (accuracy >= 85 && activeRun.correct >= 6) unlockBadge('all_round', newly);
      }
      for (const b of newly) {
        if (!activeRun.newBadges.includes(b)) activeRun.newBadges.push(b);
      }
      const eco = data.BALANCE.economy || { starCoins: { 0: 10, 1: 20, 2: 35, 3: 60 }, comboCoinStep: 3, comboCoinReward: 10, comboCoinCap: 45, lengthBonus: { 8: 0, 12: 15, 16: 35 }, firstClearBonus: 40 };
      const runStars = accuracy >= 100 ? 3 : accuracy >= 80 ? 2 : accuracy >= 60 ? 1 : 0;
      let isFirstClear = false;
      let coinsEarned = 0;
      let coinBreakdown = { base: 0, combo: 0, lengthBonus: 0, firstClear: 0 };
      let missionResolution = null;

      if (activeRun.mission) {
        // HARD RULE: Campaign missions award loot/coins/unlocks strictly via resolveMissionOutcome (fail = ZERO loot!).
        // 章考/支线通过标准：每个重考槽位（知识点）最终答对过；老档恢复的无槽位局回退到题数及格线。
        const slotIds = Array.from(new Set(activeRun.deck.map((q) => q && q.slotId).filter(Boolean)));
        let allSlotsOk = null;
        let beatCleared = null;
        if (slotIds.length) {
          allSlotsOk = slotIds.every((sid) => activeRun.slotResults[sid] === true);
          const beats = activeRun.mission.beats;
          if (activeRun.mission.type === 'chapter_exam' && Array.isArray(beats) && beats.length) {
            beatCleared = {};
            for (const b of beats) {
              let ok = true;
              for (let i = 0; i < b.questions; i++) {
                if (activeRun.slotResults[`${b.id}-${i}`] !== true) ok = false;
              }
              beatCleared[b.id] = ok;
            }
          }
        }
        missionResolution = resolveMissionOutcome(
          progress.campaign,
          activeRun.mission,
          activeRun.correct,
          activeRun.answered,
          Boolean(activeRun.bossDefeated),
          beatCleared,
          allSlotsOk
        );
        progress.campaign = missionResolution.campaign;
        coinsEarned = missionResolution.coinsEarned;
        progress.coins += coinsEarned;
        coinBreakdown = { base: coinsEarned, combo: 0, lengthBonus: 0, firstClear: 0 };
        if (missionResolution.lootGranted.clearBadge) {
          unlockBadge(missionResolution.lootGranted.clearBadge, newly);
          if (!activeRun.newBadges.includes(missionResolution.lootGranted.clearBadge)) {
            activeRun.newBadges.push(missionResolution.lootGranted.clearBadge);
          }
        }
      } else {
        if (activeRun.unitId) {
          const upd = updateUnitStat(activeRun.unitId, accuracy);
          isFirstClear = upd.isFirstClear;
        }
        const baseCoins = eco.starCoins[runStars] != null ? eco.starCoins[runStars] : 10;
        const cap = eco.comboCoinCap || 45;
        const comboCoins = activeRun.maxStreak >= eco.comboCoinStep
          ? Math.min(cap, Math.floor(activeRun.maxStreak / eco.comboCoinStep) * eco.comboCoinReward)
          : 0;
        const lengthBonus = (eco.lengthBonus && eco.lengthBonus[activeRun.targetLength]) || 0;
        const firstClearCoins = isFirstClear ? eco.firstClearBonus : 0;
        coinsEarned = baseCoins + comboCoins + lengthBonus + firstClearCoins;
        progress.coins += coinsEarned;
        coinBreakdown = { base: baseCoins, combo: comboCoins, lengthBonus, firstClear: firstClearCoins };
      }

      const meta = activeRun.unitId ? unitById(data, activeRun.unitId) : null;
      const summary = {
        id: activeRun.id,
        mode: activeRun.mode,
        semester: activeRun.semester,
        unitId: activeRun.unitId,
        unitLabel: activeRun.mission ? activeRun.mission.title : (meta ? `${meta.code} ${meta.title}` : null),
        difficulty: activeRun.difficulty,
        targetLength: activeRun.targetLength,
        correct: activeRun.correct,
        total: activeRun.answered,
        accuracy,
        unitStars: runStars,
        starsEarned: activeRun.starsEarned,
        coinsEarned,
        coinBreakdown,
        isFirstClear,
        maxStreak: activeRun.maxStreak,
        dimsumCount: activeRun.dimsum.length,
        missionResolution: missionResolution ? clone(missionResolution) : null,
        finishedAt: nowFn(),
      };
      progress.history.unshift(summary);
      progress.history = progress.history.slice(0, data.BALANCE.maxHistoryEntries);
      activeRun.summary = summary;
      phase = 'settled';
    }
    return getState();
  }

  function pause() { if (phase === 'playing') phase = 'paused'; return getState(); }
  function resume() { if (phase === 'paused') phase = 'playing'; return getState(); }
  function goHome() {
    phase = 'ready';
    activeRun = null;
    if (progress.campaign) progress.campaign.activeMission = null;
    return getState();
  }
  function setCampaign(nextCampaign) {
    progress.campaign = normalizeCampaign(nextCampaign);
    return clone(progress.campaign);
  }
  function setDifficulty(diff) { if (data.BALANCE.difficulties[diff]) progress.difficulty = diff; return getState(); }
  function setPracticeLength(len) {
    const n = Number(len);
    if ([8, 12, 16].includes(n)) progress.practiceLength = n;
    return getState();
  }
  function setBattleTheme(_themeId) {
    progress.battleTheme = 'delta';
    return progress.battleTheme;
  }
  function getRankForAccuracy(acc) {
    const tiers = (data.BALANCE && data.BALANCE.rankTiers) || [
      { min: 100, tier: 'SSS', label: '教科书级封神！', color: '#fde047' },
      { min: 90, tier: 'SS', label: '全场焦点', color: '#f472b6' },
      { min: 80, tier: 'S', label: '稳稳拿捏', color: '#38bdf8' },
      { min: 60, tier: 'A', label: '渐入佳境', color: '#34d399' },
      { min: 0, tier: 'B', label: '萌新上号', color: '#94a3b8' },
    ];
    return tiers.find((t) => acc >= t.min) || tiers[tiers.length - 1];
  }
  function setGrade(grade) { if (Number(grade) === 1) progress.grade = 1; return getState(); }
  function setSemester(sem) { if (['1A', '1B', 'all'].includes(sem)) progress.semester = sem; return getState(); }
  function setSubject(subj) { if (['cn', 'math', 'en'].includes(subj)) progress.subject = subj; return getState(); }
  function updateAudioSettings(patch) {
    if (!patch || typeof patch !== 'object') return clone(progress.audioSettings);
    const next = Object.assign({}, progress.audioSettings, patch);
    if (!['slow', 'normal', 'brisk'].includes(next.speed)) next.speed = 'normal';
    progress.audioSettings = next;
    progress.soundOn = Boolean(next.sfxOn);
    progress.speechOn = Boolean(next.speechOn);
    return clone(progress.audioSettings);
  }
  function toggleSound() { progress.soundOn = !progress.soundOn; progress.audioSettings.sfxOn = progress.soundOn; return progress.soundOn; }
  function toggleSpeech() { progress.speechOn = !progress.speechOn; progress.audioSettings.speechOn = progress.speechOn; return progress.speechOn; }
  function resetProgress() { progress = migrateProgress(null, data); phase = 'ready'; activeRun = null; return getState(); }
  function reseed(newSeed) { seed = (newSeed >>> 0) || 1; rng = mulberry32(seed); }
  function getState() {
    return {
      phase,
      seed,
      progress: clone(progress),
      run: activeRun
        ? {
            id: activeRun.id,
            mode: activeRun.mode,
            semester: activeRun.semester,
            unitId: activeRun.unitId,
            difficulty: activeRun.difficulty,
            targetLength: activeRun.targetLength,
            mission: clone(activeRun.mission || null),
            missionPerkNote: activeRun.missionPerkNote || '',
            bossDefeated: Boolean(activeRun.bossDefeated),
            index: activeRun.index,
            total: activeRun.deck.length,
            answered: activeRun.answered,
            correct: activeRun.correct,
            starsEarned: activeRun.starsEarned,
            streak: activeRun.streak,
            maxStreak: activeRun.maxStreak,
            dimsum: clone(activeRun.dimsum),
            newBadges: clone(activeRun.newBadges),
            awaitingNext: activeRun.awaitingNext,
            lastFeedback: clone(activeRun.lastFeedback),
            slotResults: Object.assign({}, activeRun.slotResults),
            summary: clone(activeRun.summary || null),
            currentQuestion: clone(getCurrentQuestion()),
          }
        : null,
    };
  }
  function serialize() {
    return {
      version: 7,
      seed,
      phase: phase === 'settled' ? 'ready' : phase,
      progress: clone(progress),
      activeRun: phase === 'playing' || phase === 'paused' ? clone(activeRun) : null,
    };
  }
  function restore(snap) {
    if (!snap || typeof snap !== 'object') return false;
    if (snap.progress && typeof snap.progress === 'object') {
      progress = migrateProgress(snap.progress, data);
    }
    if (snap.activeRun && Array.isArray(snap.activeRun.deck) && snap.activeRun.index < snap.activeRun.deck.length) {
      activeRun = clone(snap.activeRun);
      phase = 'paused';
    } else {
      activeRun = null;
      phase = 'ready';
    }
    if (typeof snap.seed === 'number') {
      seed = snap.seed >>> 0;
      rng = mulberry32(seed);
    }
    return true;
  }

  function commitProgress(next) {
    if (next && typeof next === 'object') {
      progress = migrateProgress(next, data);
    }
    return clone(progress);
  }

  return {
    startRun,
    submitAnswer,
    nextQuestion,
    pause,
    resume,
    goHome,
    setDifficulty,
    setPracticeLength,
    setBattleTheme,
    setCampaign,
    getRankForAccuracy,
    setGrade,
    setSemester,
    setSubject,
    getUnitsFor,
    getLessonFor,
    drawPack,
    updateAudioSettings,
    toggleSound,
    toggleSpeech,
    resetProgress,
    reseed,
    getState,
    commitProgress,
    serialize,
    restore,
  };
}

export { createGameEngine, createDefaultProgress, migrateProgress, mulberry32, shuffle, uniqueChoices };
export const ENGINE_API = { createGameEngine, createDefaultProgress, migrateProgress };
export default ENGINE_API;
