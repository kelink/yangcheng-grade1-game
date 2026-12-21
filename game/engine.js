/**
 * 《羊城小状元：早茶闯关记》v2 纯确定性游戏引擎
 * 支持：
 * - 按学期（1A 上册 / 1B 下册 / all 全部）
 * - 按科目（mix 全科 / cn / math / en）
 * - 按教材具体单元（unitId，例如 cn_1b_u1 / math_1b_u6 / en_1b_u3）
 * - 每单元星级掌握度（0~3 ⭐）自动记录
 */
(function (root) {
  'use strict';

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

  function createDefaultAudioSettings() {
    return {
      zhVoiceURI: '',
      enVoiceURI: '',
      speed: 'normal', // slow | normal | brisk
      sfxOn: true,
      speechOn: true,
      bgmOn: false,
      praiseVoiceOn: true,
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
      coins: 25,
      cards: {}, // { [cardId]: count }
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
    def.coins = startCoins;
    if (!raw || typeof raw !== 'object') return def;

    const p = Object.assign({}, def, clone(raw));
    if (!p.bySubject || typeof p.bySubject !== 'object') p.bySubject = def.bySubject;
    ['cn', 'math', 'en'].forEach((k) => {
      if (!p.bySubject[k]) p.bySubject[k] = { answered: 0, correct: 0 };
    });
    if (!p.unitStats || typeof p.unitStats !== 'object') p.unitStats = {};
    if (!raw.firstClearedUnits || typeof raw.firstClearedUnits !== 'object') {
      p.firstClearedUnits = {};
      // Backfill existing >= 1★ units so migrated v2 players aren't falsely double-awarded first-clear on already cleared units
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
    if (typeof p.coins !== 'number' || Number.isNaN(p.coins) || p.coins < 0) p.coins = startCoins;
    if (!p.cards || typeof p.cards !== 'object' || Array.isArray(p.cards)) p.cards = {};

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
    p.soundOn = Boolean(p.audioSettings.sfxOn);
    p.speechOn = Boolean(p.audioSettings.speechOn);
    return p;
  }

  function getTodayKey(nowMs) {
    const d = new Date(nowMs);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function unitById(data, unitId) {
    return data.UNITS.find((u) => u.id === unitId) || null;
  }

  function createGameEngine(data, options) {
    if (!data || !data.BALANCE || !Array.isArray(data.UNITS)) {
      throw new Error('createGameEngine requires v2 GZ_GRADE1_DATA');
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

    // ==================== 语文按单元出题 ====================
    function makeCnForUnit(unitId, usedKeys) {
      const unitMeta = unitById(data, unitId);
      const bank = data.CN_BANK.filter((x) => x.unit === unitId);
      const fresh = bank.filter((x) => !usedKeys.has(`cn_${x.unit}_${x.prompt}_${x.big}`));
      const item = pick(fresh.length ? fresh : bank, rng);
      usedKeys.add(`cn_${item.unit}_${item.prompt}_${item.big}`);
      const isPoem = item.big && item.big.length >= 7;
      return {
        id: nextId('cn'),
        key: `cn_${item.unit}_${item.tag}`,
        subject: 'cn',
        unitId,
        unitCode: unitMeta ? unitMeta.code : '',
        kind: 'cn_unit',
        tag: `${unitMeta ? unitMeta.code + ' · ' : ''}${item.tag}`,
        prompt: item.prompt,
        bigDisplay: item.big,
        isPoem,
        emoji: item.emoji,
        speakText: item.speak || item.prompt,
        speakLang: 'zh-CN',
        hint: item.hint,
        options: shuffle(item.opts, rng).map((o) => ({ value: o, label: o })),
        answer: item.ans,
        topicLabel: `语文·${item.tag}`,
      };
    }

    // ==================== 数学按单元出题 ====================
    function makeMathForUnit(unitId, usedKeys) {
      const unitMeta = unitById(data, unitId);
      const tagPrefix = unitMeta ? `${unitMeta.code} · ` : '';

      if (unitId === 'math_1a_u0') {
        const fresh = data.MATH_POSITIONS.filter((x) => !usedKeys.has(`m_pos_${x.scene}`));
        const item = pick(fresh.length ? fresh : data.MATH_POSITIONS, rng);
        usedKeys.add(`m_pos_${item.scene}`);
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
          const pool = [0, 1, 2, 3, 4, 5];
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
            speakText: `${total} 可以分成 ${left} 和几？`,
            speakLang: 'zh-CN',
            hint: `划掉 ${left} 个，看还剩下几个就是答案！`,
            options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
            answer: String(ans),
            topicLabel: '数学·5以内分与合',
          };
        }
        if (r < 0.7) {
          const a = 1 + Math.floor(rng() * 4);
          const b = 1 + Math.floor(rng() * (5 - a));
          const ans = a + b;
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
            speakText: `${a} 加 ${b} 等于几？`,
            speakLang: 'zh-CN',
            hint: `左边 ${a} 个，右边 ${b} 个，合起来数一数`,
            options: uniqueChoices(ans, [0, 1, 2, 3, 4, 5], 4, rng).map((n) => ({ value: String(n), label: String(n) })),
            answer: String(ans),
            topicLabel: '数学·5以内加法',
          };
        }
        const a = 2 + Math.floor(rng() * 4); // 2..5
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
        if (r < 0.25) {
          const left = 1 + Math.floor(rng() * 10);
          let right = rng() < 0.25 ? left : 1 + Math.floor(rng() * 10);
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
        if (r < 0.65) {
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
            prompt: '十格点心盘里一共有几个？',
            bigDisplay: `${a} + ${b} = ?`,
            visual: { type: 'tenframe', a, b, target: 10 },
            speakText: `${a} 加 ${b} 等于几？`,
            speakLang: 'zh-CN',
            hint: `先看 ${a}，再接着数 ${b} 个！`,
            options: uniqueChoices(ans, [ans - 2, ans - 1, ans + 1, ans + 2, 10].filter((n) => n >= 0 && n <= 12), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
            answer: String(ans),
            topicLabel: '数学·6~10加减法',
          };
        }
        const a = 6 + Math.floor(rng() * 5); // 6..10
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
          speakText: '这个立体图形叫什么名字？',
          speakLang: 'zh-CN',
          hint: s.hint,
          options: shuffle(data.MATH_SHAPES_3D, rng).map((x) => ({ value: x.name, label: x.name })),
          answer: s.name,
          topicLabel: '数学·认识立体图形',
        };
      }

      if (unitId === 'math_1a_u4') {
        const num = 11 + Math.floor(rng() * 10); // 11..20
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
          prompt: '点右边🍓把蒸笼凑满 10，再选得数：',
          bigDisplay: `${a} + ${b} = ?`,
          visual: { type: 'make10', a, b, need, rest },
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
          speakText: '这个平面图形叫什么名字？',
          speakLang: 'zh-CN',
          hint: s.hint,
          options: shuffle(data.MATH_SHAPES_2D, rng).slice(0, 4).some((x) => x.id === s.id)
            ? shuffle(data.MATH_SHAPES_2D, rng).slice(0, 4).map((x) => ({ value: x.name, label: x.name }))
            : shuffle([s, ...shuffle(data.MATH_SHAPES_2D.filter((x) => x.id !== s.id), rng).slice(0, 3)], rng).map((x) => ({ value: x.name, label: x.name })),
          answer: s.name,
          topicLabel: '数学·认识平面图形',
        };
      }

      if (unitId === 'math_1b_u2') {
        const a = 11 + Math.floor(rng() * 8); // 11..18
        const b = (a - 10) + 1 + Math.floor(rng() * Math.max(1, 9 - (a - 10))); // force borrow
        const ans = a - b;
        return {
          id: nextId('m_sub20'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'sub20',
          tag: `${tagPrefix}破十法减法`,
          prompt: `算一算还剩几个点心？`,
          bigDisplay: `${a} - ${b} = ?`,
          visual: { type: 'takeaway', a, b },
          speakText: `${a} 减 ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `破十法：把 ${a} 分成 10 和 ${a - 10}，先算 10 - ${b} = ${10 - b}，再加上 ${a - 10} = ${ans}！`,
          options: uniqueChoices(ans, [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 1 && n <= 15), 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·20以内退位减法',
        };
      }

      if (unitId === 'math_1b_u3') {
        if (rng() < 0.5) {
          const tens = 2 + Math.floor(rng() * 8); // 2..9
          const ones = 1 + Math.floor(rng() * 9);
          const num = tens * 10 + ones;
          const pool = [ones * 10 + tens, num + 10, num - 10, num + 1].filter((n) => n >= 10 && n <= 99);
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
            speakText: `${tens} 个十和 ${ones} 个一是多少？`,
            speakLang: 'zh-CN',
            hint: `十位写 ${tens}，个位写 ${ones}，读作 ${num}`,
            options: uniqueChoices(num, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
            answer: String(num),
            topicLabel: '数学·100以内数的认识',
          };
        }
        const left = 12 + Math.floor(rng() * 85);
        let right = rng() < 0.2 ? left : 12 + Math.floor(rng() * 85);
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
        const isTens = rng() < 0.5;
        let a, b, op, ans;
        if (isTens) {
          a = (2 + Math.floor(rng() * 6)) * 10;
          b = (1 + Math.floor(rng() * 3)) * 10;
          op = rng() < 0.5 ? '+' : '-';
          ans = op === '+' ? a + b : a - b;
        } else {
          a = 20 + Math.floor(rng() * 60);
          b = 2 + Math.floor(rng() * 7);
          const canAdd = (a % 10) + b < 10;
          op = canAdd && rng() < 0.5 ? '+' : (a % 10 >= b ? '-' : '+');
          ans = op === '+' ? a + b : a - b;
        }
        const pool = [ans - 10, ans + 10, ans - 1, ans + 1, ans + 2].filter((n) => n >= 0 && n <= 99);
        return {
          id: nextId('m_m100'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'mental100',
          tag: `${tagPrefix}口算小能手`,
          prompt: '直接口算得出答案：',
          bigDisplay: `${a} ${op} ${b} = ?`,
          speakText: `${a} ${op === '+' ? '加' : '减'} ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: '十位跟十位算，个位跟个位算！',
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·100以内口算',
        };
      }

      if (unitId === 'math_1b_u5') {
        const op = rng() < 0.55 ? '+' : '-';
        const t1 = 2 + Math.floor(rng() * 5);
        const o1 = op === '+' ? 1 + Math.floor(rng() * 5) : 4 + Math.floor(rng() * 5);
        const t2 = 1 + Math.floor(rng() * (op === '+' ? 3 : t1 - 1));
        const o2 = op === '+' ? 1 + Math.floor(rng() * (9 - o1)) : 1 + Math.floor(rng() * o1);
        const a = t1 * 10 + o1;
        const b = t2 * 10 + o2;
        const ans = op === '+' ? a + b : a - b;
        const pool = [ans + 10, ans - 10, ans + 1, ans - 1, ans + 2].filter((n) => n >= 10 && n <= 99);
        return {
          id: nextId('m_col100'),
          subject: 'math',
          unitId,
          unitCode: unitMeta.code,
          kind: 'column100',
          tag: `${tagPrefix}竖式对齐算`,
          prompt: '相同数位对齐，先算个位再算十位：',
          bigDisplay: `${a} ${op} ${b} = ?`,
          visual: { type: 'column', a, b, op },
          speakText: `${a} ${op === '+' ? '加' : '减'} ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `个位：${o1} ${op} ${o2} = ${op === '+' ? o1 + o2 : o1 - o2}；十位：${t1} ${op} ${t2} = ${op === '+' ? t1 + t2 : t1 - t2}`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: '数学·100以内笔算',
        };
      }

      if (unitId === 'math_1b_u6') {
        const item = pick(data.MATH_SHOP_ITEMS, rng);
        const pay = item.price <= 5 ? pick([5, 10], rng) : pick([10, 20], rng);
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
        speakText: '现在钟表上是几点？',
        speakLang: 'zh-CN',
        hint: half ? '分针指着 6 就是半点，看时针刚过几！' : '分针指着 12 就是整点，时针指几就是几时！',
        options: uniqueChoices(ans, [fmt(hour, half ? 0 : 30), fmt(alt1, minute), fmt(alt2, minute), fmt(alt1, half ? 0 : 30)], 4, rng).map((v) => ({ value: v, label: v })),
        answer: ans,
        topicLabel: '数学·认识钟表（拓展）',
      };
    }

    // ==================== 英语按广州《英语口语》单元出题 ====================
    function makeEnForUnit(unitId, usedKeys) {
      const unitMeta = unitById(data, unitId);
      const pack = data.EN_UNIT_DATA[unitId];
      if (!pack) return makeEnForUnit('en_1a_u4', usedKeys);

      const tagPrefix = unitMeta ? `${unitMeta.code} · ` : '';

      // 优先出特色题型：方位介词捉迷藏（U3 下册）
      if (pack.prepositions && pack.prepositions.length && rng() < 0.55) {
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

      // 情景口语
      if (pack.phrases && pack.phrases.length && rng() < 0.38) {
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

      // 单词气球（严格无颜色剧透）
      const words = pack.words;
      const fresh = words.filter((w) => !usedKeys.has(`en_w_${unitId}_${w.en}`));
      const item = pick(fresh.length ? fresh : words, rng);
      usedKeys.add(`en_w_${unitId}_${item.en}`);

      const sameUnitOthers = words.filter((w) => w.en !== item.en);
      let distractors = shuffle(sameUnitOthers, rng).slice(0, 3);
      if (distractors.length < 3) {
        const allOthers = Object.values(data.EN_UNIT_DATA)
          .flatMap((u) => u.words)
          .filter((w) => w.en !== item.en && !distractors.some((d) => d.en === w.en));
        distractors = distractors.concat(shuffle(allOthers, rng).slice(0, 3 - distractors.length));
      }
      const choices = shuffle([item, ...distractors], rng);

      const listenToZh = rng() < 0.5;
      if (listenToZh) {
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
        options: choices.map((c) => ({ value: c.en, label: c.en, swatch: null })), // 防剧透
        answer: item.en,
        topicLabel: `英语·${unitMeta.code}「${item.en}」`,
      };
    }

    function pickUnitsPool(mode, semester) {
      return data.UNITS.filter((u) => {
        if (u.id === 'math_extra_clock' && mode === 'mix') return false;
        const matchSubj = mode === 'mix' ? true : u.subject === mode;
        const matchSem = semester === 'all' ? true : u.semester === semester;
        return matchSubj && matchSem;
      });
    }

    function buildDeck(mode, semester, unitId, difficulty) {
      const cfg = data.BALANCE.difficulties[difficulty] || data.BALANCE.difficulties.normal;
      const usedKeys = new Set();

      if (unitId) {
        const meta = unitById(data, unitId);
        if (!meta) throw new Error(`Unknown unitId: ${unitId}`);
        const total = cfg.unitLength;
        return Array.from({ length: total }, () => {
          if (meta.subject === 'cn') return makeCnForUnit(unitId, usedKeys);
          if (meta.subject === 'math') return makeMathForUnit(unitId, usedKeys);
          return makeEnForUnit(unitId, usedKeys);
        });
      }

      const pool = pickUnitsPool(mode, semester);
      const total = cfg.roundLength;
      const subjects =
        mode === 'mix'
          ? Array.from({ length: total }, (_, i) => ['cn', 'math', 'en'][i % 3])
          : Array.from({ length: total }, () => mode);

      return subjects.map((subj) => {
        const subUnits = pool.filter((u) => u.subject === subj);
        const chosen = pick(subUnits, rng);
        if (subj === 'cn') return makeCnForUnit(chosen.id, usedKeys);
        if (subj === 'math') return makeMathForUnit(chosen.id, usedKeys);
        return makeEnForUnit(chosen.id, usedKeys);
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
      // 5-pack guarantee: at least 1 SR+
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

      if (arg1 && typeof arg1 === 'object') {
        if (arg1.mode) mode = arg1.mode;
        if (arg1.semester) semester = arg1.semester;
        if (arg1.unitId) unitId = arg1.unitId;
        if (arg1.difficulty) difficulty = arg1.difficulty;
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
      if (!data.BALANCE.difficulties[difficulty]) difficulty = 'normal';

      progress.difficulty = difficulty;
      progress.semester = semester;

      const deck = buildDeck(mode, semester, unitId, difficulty);
      activeRun = {
        id: nextId('run'),
        mode,
        semester,
        unitId,
        difficulty,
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
          isRetry,
          newBadges: newlyUnlocked,
        };
      } else {
        activeRun.streak = 0;
        recordWeakSpot(q.topicLabel, 1);
        if (!isRetry) {
          const retryQ = Object.assign({}, clone(q), {
            id: nextId('retry'),
            isRetry: true,
            options: shuffle(q.options, rng),
          });
          const insertAt = Math.min(activeRun.deck.length, activeRun.index + 1 + data.BALANCE.retryDelayQuestions);
          activeRun.deck.splice(insertAt, 0, retryQ);
        }
        checkBadges(newlyUnlocked);
        const encPool = (data.ENCOURAGE_WORDS && data.ENCOURAGE_WORDS.length)
          ? data.ENCOURAGE_WORDS
          : ['没关系，我们记住它！'];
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
          isRetry,
          newBadges: newlyUnlocked,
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

      if (activeRun.index >= activeRun.deck.length) {
        const newly = [];
        const accuracy = activeRun.answered > 0 ? Math.round((activeRun.correct / activeRun.answered) * 100) : 0;
        unlockBadge('first_run', newly);
        if (accuracy >= 85 && activeRun.correct >= 6) unlockBadge('all_round', newly);
        for (const b of newly) {
          if (!activeRun.newBadges.includes(b)) activeRun.newBadges.push(b);
        }
        const eco = data.BALANCE.economy || { starCoins: { 0: 10, 1: 20, 2: 35, 3: 60 }, comboCoinStep: 3, comboCoinReward: 10, firstClearBonus: 40 };
        const runStars = accuracy >= 100 ? 3 : accuracy >= 80 ? 2 : accuracy >= 60 ? 1 : 0;
        let isFirstClear = false;
        if (activeRun.unitId) {
          const upd = updateUnitStat(activeRun.unitId, accuracy);
          isFirstClear = upd.isFirstClear;
        }
        const baseCoins = eco.starCoins[runStars] != null ? eco.starCoins[runStars] : 10;
        const comboCoins = activeRun.maxStreak >= eco.comboCoinStep
          ? Math.min(30, Math.floor(activeRun.maxStreak / eco.comboCoinStep) * eco.comboCoinReward)
          : 0;
        const firstClearCoins = isFirstClear ? eco.firstClearBonus : 0;
        const coinsEarned = baseCoins + comboCoins + firstClearCoins;
        progress.coins += coinsEarned;

        const meta = activeRun.unitId ? unitById(data, activeRun.unitId) : null;
        const summary = {
          id: activeRun.id,
          mode: activeRun.mode,
          semester: activeRun.semester,
          unitId: activeRun.unitId,
          unitLabel: meta ? `${meta.code} ${meta.title}` : null,
          difficulty: activeRun.difficulty,
          correct: activeRun.correct,
          total: activeRun.answered,
          accuracy,
          unitStars: runStars,
          starsEarned: activeRun.starsEarned,
          coinsEarned,
          coinBreakdown: { base: baseCoins, combo: comboCoins, firstClear: firstClearCoins },
          isFirstClear,
          maxStreak: activeRun.maxStreak,
          dimsumCount: activeRun.dimsum.length,
          finishedAt: nowFn(),
        };
        progress.history.unshift(summary);
        progress.history = progress.history.slice(0, data.BALANCE.maxHistoryEntries);
        activeRun.summary = summary;
        phase = 'settled';
      }
      return getState();
    }

    function pause() {
      if (phase === 'playing') phase = 'paused';
      return getState();
    }
    function resume() {
      if (phase === 'paused') phase = 'playing';
      return getState();
    }
    function goHome() {
      phase = 'ready';
      activeRun = null;
      return getState();
    }
    function setDifficulty(diff) {
      if (data.BALANCE.difficulties[diff]) progress.difficulty = diff;
      return getState();
    }
    function setGrade(grade) {
      if (Number(grade) === 1) progress.grade = 1;
      return getState();
    }
    function setSemester(sem) {
      if (['1A', '1B', 'all'].includes(sem)) progress.semester = sem;
      return getState();
    }
    function setSubject(subj) {
      if (['cn', 'math', 'en'].includes(subj)) progress.subject = subj;
      return getState();
    }
    function updateAudioSettings(patch) {
      if (!patch || typeof patch !== 'object') return clone(progress.audioSettings);
      const next = Object.assign({}, progress.audioSettings, patch);
      if (!['slow', 'normal', 'brisk'].includes(next.speed)) next.speed = 'normal';
      progress.audioSettings = next;
      progress.soundOn = Boolean(next.sfxOn);
      progress.speechOn = Boolean(next.speechOn);
      return clone(progress.audioSettings);
    }
    function toggleSound() {
      progress.soundOn = !progress.soundOn;
      progress.audioSettings.sfxOn = progress.soundOn;
      return progress.soundOn;
    }
    function toggleSpeech() {
      progress.speechOn = !progress.speechOn;
      progress.audioSettings.speechOn = progress.speechOn;
      return progress.speechOn;
    }
    function resetProgress() {
      progress = migrateProgress(null, data);
      phase = 'ready';
      activeRun = null;
      return getState();
    }
    function reseed(newSeed) {
      seed = (newSeed >>> 0) || 1;
      rng = mulberry32(seed);
    }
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
              summary: clone(activeRun.summary || null),
              currentQuestion: clone(getCurrentQuestion()),
            }
          : null,
      };
    }
    function serialize() {
      return {
        version: 3,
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

    return {
      startRun,
      submitAnswer,
      nextQuestion,
      pause,
      resume,
      goHome,
      setDifficulty,
      setGrade,
      setSemester,
      setSubject,
      getUnitsFor,
      drawPack,
      updateAudioSettings,
      toggleSound,
      toggleSpeech,
      resetProgress,
      reseed,
      getState,
      serialize,
      restore,
    };
  }

  const API = { createGameEngine, createDefaultProgress, migrateProgress };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.GZ_GRADE1_ENGINE = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
