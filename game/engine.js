/**
 * 《羊城小状元：早茶闯关记》纯确定性游戏引擎
 * 遵循 Game-Anything 原则：
 * - 规则与视图完全解耦，零 DOM 依赖，可由 Node.js 直接单测通关
 * - 支持固定种子 PRNG（mulberry32），便于复现与自动评测
 * - 完整生命周期：ready -> playing <-> paused -> settled
 * - 温柔复习队列：答错不扣星，过 retryDelayQuestions 题后再出现一次巩固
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
      if (!set.some((x) => String(x) === String(item))) {
        set.push(item);
      }
    }
    return shuffle(set, rng);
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
      badges: [],
      history: [],
      weakSpots: [],
      today: { date: '', answered: 0, correct: 0 },
      difficulty: 'normal',
      soundOn: true,
      speechOn: true,
    };
  }

  function getTodayKey(nowMs) {
    const d = new Date(nowMs);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createGameEngine(data, options) {
    if (!data || !data.BALANCE) {
      throw new Error('createGameEngine requires GZ_GRADE1_DATA');
    }
    const opts = options || {};
    const nowFn = typeof opts.now === 'function' ? opts.now : () => Date.now();
    let seed = (opts.seed >>> 0) || 20261221;
    let rng = mulberry32(seed);
    let seq = 0;

    let progress = Object.assign(createDefaultProgress(), opts.progress ? clone(opts.progress) : {});
    if (!progress.bySubject) {
      progress.bySubject = createDefaultProgress().bySubject;
    }
    if (!Array.isArray(progress.badges)) progress.badges = [];
    if (!Array.isArray(progress.history)) progress.history = [];
    if (!Array.isArray(progress.weakSpots)) progress.weakSpots = [];
    if (!progress.today) progress.today = { date: '', answered: 0, correct: 0 };

    let phase = 'ready'; // ready | playing | paused | settled
    let activeRun = null;

    function nextId(prefix) {
      seq += 1;
      return `${prefix}_${seed}_${seq}`;
    }

    function maxLevelFor(difficulty) {
      return difficulty === 'easy' ? 1 : 2;
    }

    // ==================== 题目生成器 ====================
    function makeCnQuestion(difficulty, usedKeys) {
      const maxLv = maxLevelFor(difficulty);
      const types = ['pinyin', 'antonym', 'classifier', 'poem'];
      const preferred = shuffle(types, rng);

      for (const kind of preferred) {
        if (kind === 'pinyin') {
          const pool = data.CN_PINYIN.filter((x) => x.level <= maxLv && !usedKeys.has(`cn_py_${x.char}`));
          if (!pool.length) continue;
          const item = pick(pool, rng);
          usedKeys.add(`cn_py_${item.char}`);
          return {
            id: nextId('cn_py'),
            key: `cn_py_${item.char}`,
            subject: 'cn',
            kind: 'pinyin',
            tag: '拼音声调',
            prompt: `「${item.char}」的正确拼音是？`,
            bigDisplay: item.char,
            emoji: item.emoji,
            speakText: item.char,
            speakLang: 'zh-CN',
            hint: item.hint,
            options: shuffle(item.options, rng).map((o) => ({ value: o, label: o })),
            answer: item.pinyin,
            topicLabel: `语文·拼音「${item.char}」`,
          };
        }
        if (kind === 'antonym') {
          const pool = data.CN_ANTONYMS.filter((x) => x.level <= maxLv && !usedKeys.has(`cn_ant_${x.word}`));
          if (!pool.length) continue;
          const item = pick(pool, rng);
          usedKeys.add(`cn_ant_${item.word}`);
          return {
            id: nextId('cn_ant'),
            key: `cn_ant_${item.word}`,
            subject: 'cn',
            kind: 'antonym',
            tag: '反义词对对碰',
            prompt: `「${item.word}」的反义词是谁？`,
            bigDisplay: `${item.word} ↔ ?`,
            emoji: item.emoji,
            speakText: `${item.word}的反义词是什么`,
            speakLang: 'zh-CN',
            hint: item.hint,
            options: shuffle(item.options, rng).map((o) => ({ value: o, label: o })),
            answer: item.answer,
            topicLabel: `语文·反义词「${item.word}-${item.answer}」`,
          };
        }
        if (kind === 'classifier') {
          const pool = data.CN_CLASSIFIERS.filter((x) => x.level <= maxLv && !usedKeys.has(`cn_cls_${x.noun}`));
          if (!pool.length) continue;
          const item = pick(pool, rng);
          usedKeys.add(`cn_cls_${item.noun}`);
          return {
            id: nextId('cn_cls'),
            key: `cn_cls_${item.noun}`,
            subject: 'cn',
            kind: 'classifier',
            tag: '量词好搭档',
            prompt: `选对量词端上桌：`,
            bigDisplay: `${item.prefix}（  ）${item.noun}`,
            emoji: item.emoji,
            speakText: `${item.prefix}什么${item.noun}`,
            speakLang: 'zh-CN',
            hint: item.hint,
            options: shuffle(item.options, rng).map((o) => ({ value: o, label: o })),
            answer: item.answer,
            topicLabel: `语文·量词「一${item.answer}${item.noun}」`,
          };
        }
        if (kind === 'poem') {
          const pool = data.CN_POEMS.filter((x) => x.level <= maxLv && !usedKeys.has(`cn_poem_${x.line}`));
          if (!pool.length) continue;
          const item = pick(pool, rng);
          usedKeys.add(`cn_poem_${item.line}`);
          return {
            id: nextId('cn_poem'),
            key: `cn_poem_${item.line}`,
            subject: 'cn',
            kind: 'poem',
            tag: `古诗接龙 ${item.title}`,
            prompt: '补全诗句空白处：',
            bigDisplay: item.line,
            emoji: item.emoji,
            speakText: `${item.title}，${item.line.replace(/___/g, '什么')}`,
            speakLang: 'zh-CN',
            hint: item.hint,
            options: shuffle(item.options, rng).map((o) => ({ value: o, label: o })),
            answer: item.answer,
            topicLabel: `语文·古诗${item.title}`,
          };
        }
      }
      // fallback if pool exhausted
      usedKeys.clear();
      return makeCnQuestion(difficulty, usedKeys);
    }

    function makeMathQuestion(difficulty, usedKeys) {
      const types =
        difficulty === 'easy'
          ? ['add10', 'sub10', 'compare', 'shape']
          : difficulty === 'normal'
          ? ['make10', 'sub20', 'compare', 'clock', 'shape']
          : ['make10', 'sub20', 'compare', 'clock', 'shape', 'missing'];

      const kind = pick(types, rng);

      if (kind === 'add10') {
        const a = 1 + Math.floor(rng() * 8);
        const b = 1 + Math.floor(rng() * (10 - a));
        const ans = a + b;
        const pool = [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 0 && n <= 12);
        return {
          id: nextId('m_add10'),
          key: `m_add_${a}_${b}`,
          subject: 'math',
          kind: 'add10',
          tag: '点心数一数',
          prompt: `盘子里合起来有几个点心？`,
          bigDisplay: `${a} + ${b} = ?`,
          visual: { type: 'tenframe', a, b, op: '+', target: 10 },
          speakText: `${a} 加 ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `先数左边 ${a} 个，再接着往后数 ${b} 个！`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: `数学·10以内加法`,
        };
      }

      if (kind === 'sub10') {
        const a = 4 + Math.floor(rng() * 7); // 4..10
        const b = 1 + Math.floor(rng() * (a - 1));
        const ans = a - b;
        const pool = [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 0 && n <= 12);
        return {
          id: nextId('m_sub10'),
          key: `m_sub_${a}_${b}`,
          subject: 'math',
          kind: 'sub10',
          tag: '吃掉小点心',
          prompt: `原来 ${a} 个，吃掉 ${b} 个，还剩几个？`,
          bigDisplay: `${a} - ${b} = ?`,
          visual: { type: 'takeaway', a, b },
          speakText: `${a} 减 ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `划掉 ${b} 个，数一数还亮着几个`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: `数学·10以内减法`,
        };
      }

      if (kind === 'make10') {
        const a = 6 + Math.floor(rng() * 4); // 6..9
        const need = 10 - a;
        const b = need + 1 + Math.floor(rng() * (Math.min(9, 10) - need)); // a+b in 11..18
        const ans = a + b;
        const rest = b - need;
        const pool = [ans - 2, ans - 1, ans + 1, ans + 2, 10, a + b - 3].filter((n) => n >= 10 && n <= 20);
        return {
          id: nextId('m_make10'),
          key: `m_m10_${a}_${b}`,
          subject: 'math',
          kind: 'make10',
          tag: '黄金凑十笼',
          prompt: `点右边点心把蒸笼凑满 10，算一算：`,
          bigDisplay: `${a} + ${b} = ?`,
          visual: { type: 'make10', a, b, need, rest },
          speakText: `${a} 加 ${b} 等于几？先把 ${a} 凑成 10！`,
          speakLang: 'zh-CN',
          hint: `${a} 再拿 ${need} 个凑成 10，右边还剩 ${rest} 个，10 + ${rest} = ${ans}！`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: `数学·20以内凑十法`,
        };
      }

      if (kind === 'sub20') {
        const a = 11 + Math.floor(rng() * 8); // 11..18
        const b = 2 + Math.floor(rng() * 8); // 2..9
        const ans = a - b;
        const pool = [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 1 && n <= 19);
        return {
          id: nextId('m_sub20'),
          key: `m_s20_${a}_${b}`,
          subject: 'math',
          kind: 'sub20',
          tag: '20以内减法',
          prompt: `算一算还剩多少个点心？`,
          bigDisplay: `${a} - ${b} = ?`,
          visual: { type: 'takeaway', a, b },
          speakText: `${a} 减 ${b} 等于几？`,
          speakLang: 'zh-CN',
          hint: `可以先想 ${b} 加几等于 ${a}，或者拆成 10 来减！`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: `数学·20以内减法`,
        };
      }

      if (kind === 'missing') {
        const ans = 2 + Math.floor(rng() * 8);
        const a = 3 + Math.floor(rng() * 7);
        const total = a + ans;
        const pool = [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3].filter((n) => n >= 1 && n <= 15);
        return {
          id: nextId('m_miss'),
          key: `m_miss_${a}_${total}`,
          subject: 'math',
          kind: 'missing',
          tag: '神秘点心盒',
          prompt: `盒子里藏了几个虾饺？`,
          bigDisplay: `${a} + □ = ${total}`,
          visual: { type: 'box', a, total },
          speakText: `${a} 加多少等于 ${total}？`,
          speakLang: 'zh-CN',
          hint: `用 ${total} 减掉 ${a}，就能猜出盒子里有几个！`,
          options: uniqueChoices(ans, pool, 4, rng).map((n) => ({ value: String(n), label: String(n) })),
          answer: String(ans),
          topicLabel: `数学·逆向求加数`,
        };
      }

      if (kind === 'compare') {
        const max = difficulty === 'easy' ? 10 : 20;
        const left = 1 + Math.floor(rng() * max);
        let right;
        if (rng() < 0.22) {
          right = left;
        } else {
          right = 1 + Math.floor(rng() * max);
          if (right === left) right = left < max ? left + 1 : left - 1;
        }
        const ans = left > right ? '>' : left < right ? '<' : '=';
        return {
          id: nextId('m_cmp'),
          key: `m_cmp_${left}_${right}`,
          subject: 'math',
          kind: 'compare',
          tag: '鳄鱼比大小',
          prompt: `鳄鱼大嘴巴要咬更大的那一边：`,
          bigDisplay: `${left}  ○  ${right}`,
          visual: { type: 'compare', left, right },
          speakText: `${left} 和 ${right} 比大小，填大于、小于还是等于？`,
          speakLang: 'zh-CN',
          hint: `记住口诀：大口朝大数，尖尖朝小数，一样大用等于号！`,
          options: [
            { value: '>', label: '> 大于' },
            { value: '<', label: '< 小于' },
            { value: '=', label: '= 等于' },
          ],
          answer: ans,
          topicLabel: `数学·比大小`,
        };
      }

      if (kind === 'clock') {
        const hour = 1 + Math.floor(rng() * 12);
        const half = difficulty !== 'easy' && rng() < 0.5;
        const minute = half ? 30 : 0;
        const label = (h, m) => (m === 30 ? `${h}时半` : `${h}时`);
        const ans = label(hour, minute);
        const candidates = [];
        const altH1 = hour === 12 ? 1 : hour + 1;
        const altH2 = hour === 1 ? 12 : hour - 1;
        candidates.push(label(hour, half ? 0 : 30));
        candidates.push(label(altH1, minute));
        candidates.push(label(altH2, minute));
        candidates.push(label(altH1, half ? 0 : 30));
        return {
          id: nextId('m_clk'),
          key: `m_clk_${hour}_${minute}`,
          subject: 'math',
          kind: 'clock',
          tag: '珠江小钟表',
          prompt: `看一看时针和分针，现在是几点？`,
          bigDisplay: '',
          visual: { type: 'clock', hour, minute },
          speakText: `现在钟表上是几点呢？`,
          speakLang: 'zh-CN',
          hint: half ? '分针指着 6 就是半点，看时针刚过几！' : '分针指着 12 就是整点，时针指几就是几时！',
          options: uniqueChoices(ans, candidates, 4, rng).map((v) => ({ value: v, label: v })),
          answer: ans,
          topicLabel: `数学·认识钟表`,
        };
      }

      // shape
      const shape = pick(data.MATH_SHAPES, rng);
      return {
        id: nextId('m_shp'),
        key: `m_shp_${shape.id}`,
        subject: 'math',
        kind: 'shape',
        tag: '立体图形装箱',
        prompt: `这个立体图形叫什么名字？`,
        bigDisplay: '',
        visual: { type: 'shape', shapeId: shape.id },
        speakText: `这个立体图形叫什么名字？`,
        speakLang: 'zh-CN',
        hint: shape.hint,
        options: shuffle(data.MATH_SHAPES, rng).map((s) => ({ value: s.name, label: s.name })),
        answer: shape.name,
        topicLabel: `数学·认识立体图形`,
      };
    }

    function makeEnQuestion(difficulty, usedKeys) {
      const maxLv = maxLevelFor(difficulty);
      const roll = rng();
      if (roll < 0.22) {
        const pool = data.EN_PHRASES.filter((x) => x.level <= maxLv && !usedKeys.has(`en_p_${x.en}`));
        if (pool.length) {
          const item = pick(pool, rng);
          usedKeys.add(`en_p_${item.en}`);
          return {
            id: nextId('en_p'),
            key: `en_p_${item.en}`,
            subject: 'en',
            kind: 'en_phrase',
            tag: '英语口语情境',
            prompt: item.situation,
            bigDisplay: '',
            emoji: item.emoji,
            speakText: item.en,
            speakLang: 'en-US',
            hint: item.hint,
            options: shuffle(item.options, rng).map((o) => ({ value: o, label: o })),
            answer: item.answer,
            topicLabel: `英语·口语「${item.en}」`,
          };
        }
      }

      const pool = data.EN_WORDS.filter((x) => x.level <= maxLv && !usedKeys.has(`en_w_${x.en}`));
      const src = pool.length ? pool : data.EN_WORDS;
      const item = pick(src, rng);
      usedKeys.add(`en_w_${item.en}`);

      const sameCat = data.EN_WORDS.filter((x) => x.category === item.category && x.en !== item.en);
      const othersPool = sameCat.length >= 3 ? sameCat : data.EN_WORDS.filter((x) => x.en !== item.en);
      const distractors = shuffle(othersPool, rng).slice(0, 3);
      const choices = shuffle([item, ...distractors], rng);

      const listenToZh = rng() < 0.45;
      if (listenToZh) {
        return {
          id: nextId('en_l2z'),
          key: `en_w_${item.en}`,
          subject: 'en',
          kind: 'en_balloon_zh',
          tag: `英语气球 · ${item.category}`,
          prompt: `听声音/看单词，戳中正确的气球：`,
          bigDisplay: item.en,
          colorSwatch: null, // 不提前剧透颜色，让孩子真正读/听英文单词选气球
          emoji: '🎈',
          speakText: item.en,
          speakLang: 'en-US',
          hint: `点小喇叭再听一遍 "${item.en}" 的发音哦`,
          options: choices.map((c) => ({
            value: c.zh,
            label: `${c.emoji} ${c.zh}`,
            swatch: c.color || null,
          })),
          answer: item.zh,
          topicLabel: `英语·单词「${item.en}」`,
        };
      }

      return {
        id: nextId('en_z2e'),
        key: `en_w_${item.en}`,
        subject: 'en',
        kind: 'en_balloon_en',
        tag: `英语气球 · ${item.category}`,
        prompt: `「${item.zh}」用英语怎么说？戳对气球！`,
        bigDisplay: item.zh,
        colorSwatch: item.color || null,
        emoji: item.emoji,
        speakText: item.en,
        speakLang: 'en-US',
        hint: `先听听小喇叭里的读音，选出正确单词！`,
        options: choices.map((c) => ({
          value: c.en,
          label: c.en,
          swatch: null, // 不在英文选项旁标色，避免直接看颜色蒙对
        })),
        answer: item.en,
        topicLabel: `英语·单词「${item.en}」`,
      };
    }

    function buildDeck(mode, difficulty) {
      const cfg = data.BALANCE.difficulties[difficulty] || data.BALANCE.difficulties.normal;
      const total = cfg.roundLength;
      const usedKeys = new Set();
      const subjects =
        mode === 'cn'
          ? Array.from({ length: total }, () => 'cn')
          : mode === 'math'
          ? Array.from({ length: total }, () => 'math')
          : mode === 'en'
          ? Array.from({ length: total }, () => 'en')
          : Array.from({ length: total }, (_, i) => ['cn', 'math', 'en'][i % 3]);

      return subjects.map((subj) => {
        if (subj === 'cn') return makeCnQuestion(difficulty, usedKeys);
        if (subj === 'math') return makeMathQuestion(difficulty, usedKeys);
        return makeEnQuestion(difficulty, usedKeys);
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

    function recordWeakSpot(topicLabel, deltaWrong) {
      const idx = progress.weakSpots.findIndex((w) => w.topic === topicLabel);
      if (deltaWrong > 0) {
        if (idx >= 0) {
          progress.weakSpots[idx].count += deltaWrong;
        } else {
          progress.weakSpots.unshift({ topic: topicLabel, count: deltaWrong });
        }
        progress.weakSpots.sort((a, b) => b.count - a.count);
        progress.weakSpots = progress.weakSpots.slice(0, 8);
      } else if (idx >= 0) {
        progress.weakSpots[idx].count -= 1;
        if (progress.weakSpots[idx].count <= 0) {
          progress.weakSpots.splice(idx, 1);
        }
      }
    }

    // ==================== 公共动作 ====================
    function startRun(mode, difficulty) {
      const validMode = ['mix', 'cn', 'math', 'en'].includes(mode) ? mode : 'mix';
      const validDiff = data.BALANCE.difficulties[difficulty] ? difficulty : progress.difficulty || 'normal';
      progress.difficulty = validDiff;
      const deck = buildDeck(validMode, validDiff);
      activeRun = {
        id: nextId('run'),
        mode: validMode,
        difficulty: validDiff,
        deck,
        index: 0,
        retryQueue: [],
        answered: 0,
        correct: 0,
        firstTryCorrect: 0,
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
      if (phase !== 'playing' || !activeRun) {
        return { ok: false, reason: 'not_playing' };
      }
      if (activeRun.awaitingNext) {
        return { ok: false, reason: 'awaiting_next' };
      }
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
        if (!isRetry) activeRun.firstTryCorrect += 1;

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

        activeRun.lastFeedback = {
          correct: true,
          chosen: String(value),
          answer: String(q.answer),
          starsGained: gained,
          comboBonus: bonus > 0,
          streak: activeRun.streak,
          praise: pick(data.PRAISE_WORDS, rng),
          reward,
          hint: q.hint,
          isRetry,
          newBadges: newlyUnlocked,
        };
      } else {
        activeRun.streak = 0;
        recordWeakSpot(q.topicLabel, 1);

        // 温柔复习：非重练题过 2 题悄悄再出现一次，最多重练 1 次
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
        activeRun.lastFeedback = {
          correct: false,
          chosen: String(value),
          answer: String(q.answer),
          starsGained: 0,
          comboBonus: false,
          streak: 0,
          praise: '没关系，我们记住它！',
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
      if (phase !== 'playing' || !activeRun) return getState();
      if (!activeRun.awaitingNext) return getState();

      activeRun.awaitingNext = false;
      activeRun.lastFeedback = null;
      activeRun.index += 1;

      if (activeRun.index >= activeRun.deck.length) {
        // 结算
        const newly = [];
        const accuracy = activeRun.answered > 0 ? Math.round((activeRun.correct / activeRun.answered) * 100) : 0;
        unlockBadge('first_run', newly);
        if (activeRun.mode === 'mix' && accuracy >= 85) {
          unlockBadge('all_round', newly);
        }
        for (const b of newly) {
          if (!activeRun.newBadges.includes(b)) activeRun.newBadges.push(b);
        }

        const summary = {
          id: activeRun.id,
          mode: activeRun.mode,
          difficulty: activeRun.difficulty,
          correct: activeRun.correct,
          total: activeRun.answered,
          accuracy,
          starsEarned: activeRun.starsEarned,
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
      if (data.BALANCE.difficulties[diff]) {
        progress.difficulty = diff;
      }
      return getState();
    }

    function toggleSound() {
      progress.soundOn = !progress.soundOn;
      return progress.soundOn;
    }

    function toggleSpeech() {
      progress.speechOn = !progress.speechOn;
      return progress.speechOn;
    }

    function resetProgress() {
      progress = createDefaultProgress();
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
        version: 1,
        seed,
        phase: phase === 'settled' ? 'ready' : phase,
        progress: clone(progress),
        activeRun: phase === 'playing' || phase === 'paused' ? clone(activeRun) : null,
      };
    }

    function restore(snap) {
      if (!snap || typeof snap !== 'object') return false;
      if (snap.progress && typeof snap.progress === 'object') {
        progress = Object.assign(createDefaultProgress(), clone(snap.progress));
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
      toggleSound,
      toggleSpeech,
      resetProgress,
      reseed,
      getState,
      serialize,
      restore,
    };
  }

  const API = { createGameEngine, createDefaultProgress };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.GZ_GRADE1_ENGINE = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
