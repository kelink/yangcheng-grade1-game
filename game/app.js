/**
 * 《羊城超能特训营 · 知识大乱斗》v6 视图与交互层
 * - 新增俏皮可爱/现代抖音风/无厘头搞笑 NPC 任务提示系统（4大主题纯矢量SVG头像 × 5表情 + 绝不剧透提示）
 * - 全部 5 大专项小游戏前置「① 教学原理 → ② 解题/练习方法 → ③ 开玩！」NPC 课前简报卡
 * - 完整保留 v5 全部能力：四大主题竞技场、三阶教学剧场、8/12/16题强化、32张全息盲盒卡及 v1~v5 无损迁移
 */
(function () {
  'use strict';

  const DATA = window.GZ_GRADE1_DATA;
  const CARDS_MOD = window.GZ_GRADE1_CARDS;
  const ENGINE_MOD = window.GZ_GRADE1_ENGINE;
  const PRACTICE_MOD = window.GZ_GRADE1_PRACTICE;
  const BATTLE_MOD = window.GZ_GRADE1_BATTLE;
  const NPC_MOD = window.GZ_GRADE1_NPC;
  const STORAGE_KEY = 'yangcheng_grade1_save_v6';

  const MODE_META = {
    mix: { name: '全科巅峰大乱斗', icon: '🔥', sub: '语数英轮流上场，直接冲刺封神' },
    cn: { name: '超能语文舱', icon: '🥟', sub: '新统编版语文（拼音·拼读·田字格·阅读）' },
    math: { name: '高能数学实验室', icon: '🚂', sub: '新人教版数学（7大原理动画·凑十·购物街）' },
    en: { name: '霓虹英语频道', icon: '🎧', sub: '广州《英语口语》（听力·对话·口语·书写）' },
  };

  const RARITY_META = {
    R: { label: 'R', name: '精良', color: '#2563eb' },
    SR: { label: 'SR', name: '稀有', color: '#7c3aed' },
    SSR: { label: 'SSR', name: '超稀有', color: '#d97706' },
    UR: { label: 'UR', name: '传说极光', color: '#db2777' },
  };

  const MATH_LAB_PRESETS = [
    { id: 'make10', label: '凑十笼', anim: { type: 'make10', a: 8, b: 5, need: 2, rest: 3, ans: 13 } },
    { id: 'break10', label: '破十法', anim: { type: 'break10', a: 14, b: 6, tenLeft: 4, ones: 4, ans: 8 } },
    { id: 'bonds', label: '分与合', anim: { type: 'bonds', total: 7, left: 3, right: 4, mode: 'split' } },
    { id: 'frog_line', label: '青蛙跳', anim: { type: 'frog_line', start: 4, delta: 5, end: 9, min: 0, max: 11 } },
    { id: 'abacus_carry', label: '满十进一', anim: { type: 'abacus_carry', tens: 2, ones: 8, addOnes: 4, carry: true, resultTens: 3, resultOnes: 2 } },
    { id: 'shape_demo', label: '图形特征', anim: { type: 'shape_demo', dim: '3d', shapeId: 'sphere', name: '球', feature: '圆滚滚没有平平的面', rollable: '往任何方向都能滚动！' } },
    { id: 'shop_change', label: '购物找零', anim: { type: 'shop_change', mode: 'change', itemName: '虾饺', emoji: '🥟', price: 6, pay: 10, change: 4 } },
  ];

  function loadSave() {
    try {
      const raw =
        window.localStorage.getItem(STORAGE_KEY) ||
        window.localStorage.getItem('yangcheng_grade1_save_v5') ||
        window.localStorage.getItem('yangcheng_grade1_save_v4') ||
        window.localStorage.getItem('yangcheng_grade1_save_v3') ||
        window.localStorage.getItem('yangcheng_grade1_save_v2') ||
        window.localStorage.getItem('yangcheng_grade1_save_v1');
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function writeSave(snap) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
    } catch (_e) {}
  }

  const saved = loadSave();
  const engine = ENGINE_MOD.createGameEngine(DATA, {
    progress: saved && saved.progress ? saved.progress : undefined,
    seed: saved && typeof saved.seed === 'number' ? saved.seed : (Date.now() & 0xffffff),
  });

  let pendingResumeSnapshot =
    saved &&
    saved.activeRun &&
    Array.isArray(saved.activeRun.deck) &&
    saved.activeRun.index < saved.activeRun.deck.length
      ? saved
      : null;

  // UI 状态
  let navStep = 'grade'; // grade | semester | subject | units
  let overlayPage = null; // null | 'gacha' | 'album'
  let lessonView = null; // null | { unitId, step: 'principle'|'method', methodIdx: 0 }
  let drillModal = null; // null | { type: 'cn_blend'|'cn_trace'|'math_lab'|'en_speak'|'en_trace', idx: 0 }
  let parentModalOpen = false;
  let audioModalOpen = false;
  let albumFilter = 'all';
  let inspectCardId = null;
  let packSession = null;

  // Per-question interactive states
  let make10Moved = 0;
  let lastQuestionId = '';
  let blendState = { tappedInit: false, tappedFinal: false, collided: false };
  let mathAnimOpen = false;
  let mathAnimStep = 0;
  let mathAnimPlaying = false;
  let mathAnimTimer = null;
  let traceHasInk = false;
  let traceShowGuide = true;
  let activeTracer = null;
  let speakState = { status: 'idle', transcript: '' };
  let activeRecognition = null;
  let speakFallbackTimer = null;
  let lessonAnimStep = 0;

  let toastText = '';
  let toastTimer = null;

  // v6 NPC 任务提示系统状态（默认展开）
  let npcCollapsed = false;
  let npcShuffleSeed = 0;
  let npcLastContextKey = '';
  let npcCurrentLine = null;
  let npcAnimateNext = false;

  function isNpcEnabled() {
    const a = engine.getState().progress.audioSettings || {};
    return Boolean(NPC_MOD) && a.npcEnabled !== false;
  }

  function resolveNpcPayload(state) {
    if (overlayPage === 'gacha') {
      return { category: 'gachaOpen', subKey: '', contextKey: 'gachaOpen' };
    }
    if (lessonView) {
      const sub = lessonView.step === 'method' ? 'method' : 'principle';
      return { category: 'lesson', subKey: sub, contextKey: `lesson:${lessonView.unitId}:${sub}` };
    }
    if (state.phase === 'ready') {
      return { category: 'nav', subKey: navStep || 'grade', contextKey: `nav:${navStep || 'grade'}` };
    }
    if ((state.phase === 'playing' || state.phase === 'paused') && state.run) {
      const r = state.run;
      const q = r.currentQuestion;
      const fb = r.lastFeedback;
      if (fb) {
        if (!fb.correct) {
          return { category: 'wrong', subKey: '', contextKey: `fb:${q ? q.id : r.index}:wrong` };
        }
        if (q && q.kind === 'en_speak') {
          return { category: 'speakDone', subKey: '', contextKey: `fb:${q.id}:speakDone` };
        }
        if (fb.streak >= 2) {
          return { category: 'combo', subKey: fb.streak, contextKey: `fb:${q ? q.id : r.index}:combo${fb.streak}` };
        }
        return { category: 'correct', subKey: '', contextKey: `fb:${q ? q.id : r.index}:ok` };
      }
      if (q && (q.kind === 'cn_trace' || q.kind === 'en_trace') && traceHasInk) {
        return { category: 'traceReady', subKey: '', contextKey: `q:${q.id}:traceReady` };
      }
      if (r.total > 1 && r.index + 1 >= r.total) {
        return { category: 'lastQuestion', subKey: '', contextKey: `q:${q ? q.id : r.index}:last` };
      }
      const hintKey = NPC_MOD.mapQuestionToHintKey(q);
      return { category: 'hint', subKey: hintKey, contextKey: `q:${q ? q.id : r.index}:${hintKey}` };
    }
    if (state.phase === 'settled') {
      return { category: 'victory', subKey: '', contextKey: `settled:${state.run ? state.run.id : '0'}` };
    }
    return { category: 'nav', subKey: 'grade', contextKey: 'nav:grade' };
  }

  function renderNpcForView(state, variant, uid) {
    if (!isNpcEnabled()) return '';
    const p = state.progress;
    const payload = resolveNpcPayload(state);
    if (payload.contextKey !== npcLastContextKey) {
      npcLastContextKey = payload.contextKey;
      npcAnimateNext = true;
      npcCurrentLine = NPC_MOD.pickLine(payload.category, payload.subKey, npcShuffleSeed);
    } else if (!npcCurrentLine) {
      npcCurrentLine = NPC_MOD.pickLine(payload.category, payload.subKey, npcShuffleSeed);
    }
    const animate = npcAnimateNext;
    npcAnimateNext = false;
    const badgeCls = payload.category === 'lastQuestion'
      ? 'warn'
      : payload.category === 'combo' || payload.category === 'correct' || payload.category === 'victory'
        ? 'hot'
        : payload.category === 'wrong'
          ? 'encourage'
          : '';
    return NPC_MOD.renderNpcBarHtml({
      themeId: p.battleTheme || 'titan',
      expr: npcCurrentLine.expr,
      badge: npcCurrentLine.badge,
      badgeCls,
      text: npcCurrentLine.text,
      collapsed: npcCollapsed,
      variant: variant || 'bar',
      animate,
      uid: uid || payload.category,
    });
  }

  function stripNpcDecor(str) {
    return String(str || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
  }

  const battleThemes = DATA.BATTLE_THEMES || [];
  const themeById = (id) => battleThemes.find((t) => t.id === id) || battleThemes[0];

  // Persistent DOM scaffolding so Topbar stays at top & BattleFX canvas runs continuously at 60fps with ZERO flicker!
  const appEl = document.getElementById('app');
  const topbarDock = document.createElement('div');
  topbarDock.id = 'topbar-dock';
  const battleDock = document.createElement('div');
  battleDock.id = 'battle-dock';
  battleDock.className = 'battle-dock hidden';
  battleDock.innerHTML = `
    <div class="arena-canvas-wrap">
      <canvas id="battle-canvas" aria-label="四大超能多宇宙知识竞技场"></canvas>
      <div id="danmaku-layer" class="danmaku-layer" aria-hidden="true"></div>
    </div>
    <div id="battle-theme-bar" class="battle-theme-bar" role="tablist" aria-label="切换战斗宇宙"></div>
  `;
  const appBody = document.createElement('div');
  appBody.id = 'app-body';
  appEl.innerHTML = '';
  appEl.appendChild(topbarDock);
  appEl.appendChild(battleDock);
  appEl.appendChild(appBody);

  const battleCanvasEl = document.getElementById('battle-canvas');
  const danmakuLayerEl = document.getElementById('danmaku-layer');
  const battleThemeBarEl = document.getElementById('battle-theme-bar');
  let battleFX = null;
  let lastRenderedThemeBar = '';

  function spawnDanmaku(text, styleCls) {
    if (!danmakuLayerEl || !text) return;
    const el = document.createElement('span');
    el.className = `danmaku-item ${styleCls || ''}`;
    el.textContent = text;
    const lanes = [22, 42, 62, 78];
    const laneY = lanes[Math.floor(Math.random() * lanes.length)];
    el.style.top = `${laneY}%`;
    danmakuLayerEl.appendChild(el);
    window.setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
    // Keep DOM lean
    while (danmakuLayerEl.children.length > 6) {
      danmakuLayerEl.removeChild(danmakuLayerEl.firstChild);
    }
  }

  function applyThemeVars(themeId) {
    const t = themeById(themeId);
    if (!t) return;
    appEl.dataset.theme = t.id;
    appEl.style.setProperty('--arena-accent', t.accent);
    appEl.style.setProperty('--arena-accent2', t.accent2);
    appEl.style.setProperty('--arena-glow', t.glow);
    if (lastRenderedThemeBar !== t.id) {
      lastRenderedThemeBar = t.id;
      battleThemeBarEl.innerHTML = battleThemes.map((th) => `
        <button type="button" class="arena-pill ${th.id === t.id ? 'active' : ''}" data-action="set-theme" data-theme="${th.id}" role="tab" aria-selected="${th.id === t.id}">
          <span class="ap-icon">${th.icon}</span>
          <span class="ap-name">${esc(th.short)}</span>
        </button>`).join('');
    }
  }

  function ensureBattleFX() {
    if (!BATTLE_MOD || !battleCanvasEl) return null;
    const tId = engine.getState().progress.battleTheme || 'titan';
    const t = themeById(tId);
    if (!battleFX) {
      battleFX = BATTLE_MOD.createBattleFX(battleCanvasEl, {
        theme: tId,
        heroName: t ? t.heroName : '苍穹光刃战士',
        bossName: t ? t.bossName : '紫晶霸主·灭建国',
      });
    }
    return battleFX;
  }

  function syncBattleVisibility(state) {
    const themeId = state.progress.battleTheme || 'titan';
    applyThemeVars(themeId);
    const isHomePreview = !overlayPage && !drillModal && !lessonView && state.phase === 'ready' && navStep === 'grade';
    const isBattleActive = !overlayPage && !drillModal && (Boolean(lessonView) || state.phase === 'playing' || state.phase === 'paused' || state.phase === 'settled');
    const show = isHomePreview || isBattleActive;
    battleDock.classList.toggle('hidden', !show);
    battleDock.classList.toggle('is-preview', isHomePreview);
    if (show) {
      const fx = ensureBattleFX();
      if (fx) {
        if (fx.getState().theme !== themeId) {
          const t = themeById(themeId);
          fx.setTheme(themeId, t ? { heroName: t.heroName, bossName: t.bossName } : undefined);
        }
        fx.resize();
      }
      if (state.phase === 'playing' && state.run) {
        const remaining = Math.max(0, 100 - Math.round((state.run.correct / Math.max(1, state.run.total)) * 100));
        fx && fx.setVitals(100, remaining);
      } else if (state.phase === 'settled') {
        fx && fx.setVitals(100, 0);
      } else {
        fx && fx.setVitals(100, 100);
      }
    }
  }

  // ==================== 智能语音优选系统 ====================
  let cachedVoices = [];
  function refreshVoices() {
    try {
      if (typeof window.speechSynthesis === 'undefined') return [];
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length) cachedVoices = list;
      return cachedVoices;
    } catch (_e) {
      return [];
    }
  }
  refreshVoices();
  if (typeof window.speechSynthesis !== 'undefined' && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      refreshVoices();
      if (audioModalOpen) render();
    });
  }

  const ZH_PREFERRED = [
    /xiaoxiao/i, /xiaoyi/i, /yunxi/i, /xiaobei/i, /yunyang/i,
    /ting[\s-]?ting/i, /mei[\s-]?jia/i, /google\s*普通话/i, /neural/i, /natural/i,
    /online/i, /sin[\s-]?ji/i, /yu[\s-]?shu/i,
  ];
  const EN_PREFERRED = [
    /jenny/i, /aria/i, /ana/i, /ava/i, /zoe/i, /samantha/i,
    /google\s*us\s*english/i, /neural/i, /natural/i, /online/i, /allison/i, /karen/i,
  ];

  function scoreVoice(v, isZh) {
    const lang = (v.lang || '').toLowerCase();
    const name = v.name || '';
    let score = 0;
    if (isZh) {
      if (lang === 'zh-cn' || lang === 'zh_cn') score += 40;
      else if (lang.startsWith('zh-hans') || lang.startsWith('cmn')) score += 35;
      else if (lang.startsWith('zh')) score += 18;
      else return -1;
      ZH_PREFERRED.forEach((re, i) => { if (re.test(name)) score += (ZH_PREFERRED.length - i) * 6; });
    } else {
      if (lang === 'en-us' || lang === 'en_us') score += 40;
      else if (lang.startsWith('en-gb') || lang.startsWith('en-au')) score += 26;
      else if (lang.startsWith('en')) score += 15;
      else return -1;
      EN_PREFERRED.forEach((re, i) => { if (re.test(name)) score += (EN_PREFERRED.length - i) * 6; });
    }
    if (/espeak|festival|compact/i.test(name)) score -= 35;
    if (v.localService === false) score += 6;
    return score;
  }

  function rankVoices(isZh) {
    return refreshVoices()
      .map((v) => ({ voice: v, score: scoreVoice(v, isZh) }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.voice);
  }

  function pickVoice(lang, settings) {
    const isZh = (lang || 'zh-CN').toLowerCase().startsWith('zh');
    const wantedURI = isZh ? settings.zhVoiceURI : settings.enVoiceURI;
    const all = refreshVoices();
    if (wantedURI) {
      const exact = all.find((v) => v.voiceURI === wantedURI);
      if (exact) return exact;
    }
    return rankVoices(isZh)[0] || null;
  }

  function getSpeedRate(speed, isZh, forceSlow) {
    if (forceSlow) return isZh ? 0.78 : 0.72;
    if (speed === 'slow') return isZh ? 0.8 : 0.74;
    if (speed === 'brisk') return isZh ? 1.14 : 1.04;
    return isZh ? 0.98 : 0.9;
  }

  function speak(text, lang, force, forceSlow) {
    const p = engine.getState().progress;
    const a = p.audioSettings || {};
    if (!text) return;
    if (!force && (!p.speechOn || a.speechOn === false)) return;
    if (typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const isZh = (lang || 'zh-CN').toLowerCase().startsWith('zh');
      const u = new SpeechSynthesisUtterance(text);
      const voice = pickVoice(lang, a);
      if (voice) { u.voice = voice; u.lang = voice.lang || (isZh ? 'zh-CN' : 'en-US'); }
      else u.lang = isZh ? 'zh-CN' : 'en-US';
      u.rate = getSpeedRate(a.speed || 'normal', isZh, forceSlow);
      u.pitch = isZh ? 1.08 : 1.05;
      window.speechSynthesis.speak(u);
    } catch (_e) {}
  }

  // ==================== 电影级科幻 Web Audio 音效系统 ====================
  let audioCtx = null;
  let bgmTimer = null;
  let bgmStep = 0;

  function getAudio(ignoreMute) {
    if (!ignoreMute && !engine.getState().progress.soundOn) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playTone(freq, duration, type, delay, peak, slideTo) {
    const ctx = getAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  function playNoiseBurst(duration, freqCenter, delay, peak, q) {
    const ctx = getAudio();
    if (!ctx) return;
    const bufSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqCenter || 1800, ctx.currentTime + (delay || 0));
    filter.Q.setValueAtTime(q || 2.2, ctx.currentTime + (delay || 0));
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + (delay || 0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak || 0.14, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  const sfxTap = () => playTone(560, 0.06, 'sine', 0, 0.07, 820);
  const sfxLaserCharge = () => {
    playTone(180, 0.36, 'sawtooth', 0, 0.045, 760);
    playTone(360, 0.36, 'triangle', 0.04, 0.06, 1180);
  };
  const sfxSpeedWhoosh = () => {
    playNoiseBurst(0.24, 1500, 0, 0.12, 1.4);
    playTone(420, 0.18, 'triangle', 0, 0.07, 1080);
  };
  const sfxBeamSlash = () => {
    playNoiseBurst(0.16, 2800, 0, 0.11, 2.5);
    playTone(980, 0.18, 'sawtooth', 0, 0.055, 280);
    playTone(659.25, 0.16, 'triangle', 0.05, 0.11, 987.77);
  };
  const sfxBeamClash = () => {
    playTone(140, 0.35, 'sawtooth', 0, 0.09, 62);
    playNoiseBurst(0.32, 950, 0, 0.14, 1.2);
    playTone(523.25, 0.22, 'triangle', 0.06, 0.1, 1046.5);
    playTone(1318.5, 0.24, 'sine', 0.14, 0.09);
  };
  const sfxUltimateKO = () => {
    playTone(110, 0.65, 'sine', 0, 0.18, 38);
    playNoiseBurst(0.45, 650, 0, 0.18, 0.9);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      playTone(f, 0.36, 'triangle', 0.08 + i * 0.06, 0.11);
    });
  };
  const sfxShieldBlock = () => {
    playTone(460, 0.18, 'triangle', 0, 0.1, 310);
    playTone(880, 0.24, 'sine', 0.03, 0.06, 620);
  };

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function sfxCorrect(streak) {
    const th = engine.getState().progress.battleTheme || 'titan';
    if (streak >= 5) { sfxUltimateKO(); return; }
    if (streak >= 3) { sfxBeamClash(); return; }
    if (th === 'delta') {
      playNoiseBurst(0.08, 3200, 0, 0.14, 3);
      playTone(1320, 0.08, 'square', 0, 0.04, 880);
      playTone(1760, 0.12, 'sine', 0.06, 0.08);
    } else if (th === 'eggy') {
      playTone(480, 0.1, 'sine', 0, 0.11, 960);
      playTone(720, 0.12, 'triangle', 0.06, 0.11, 1280);
    } else if (th === 'pvz') {
      playTone(420, 0.07, 'triangle', 0, 0.12, 180);
      playTone(680, 0.12, 'sine', 0.05, 0.1, 1040);
    } else {
      sfxBeamSlash();
    }
    const idx = Math.min(PENTA.length - 3, Math.max(0, (streak || 1) - 1));
    playTone(PENTA[idx + 1], 0.14, 'triangle', 0.08, 0.09);
    playTone(PENTA[idx + 2], 0.22, 'sine', 0.14, 0.11);
  }
  const sfxWrong = () => sfxShieldBlock();
  const sfxFanfare = () => {
    sfxUltimateKO();
    playTone(1567.98, 0.4, 'sine', 0.36, 0.1);
  };
  const sfxPackRiser = () => { playTone(220, 0.55, 'triangle', 0, 0.09, 680); playTone(440, 0.55, 'sine', 0.05, 0.05, 1120); };
  const sfxFoilRip = () => { playNoiseBurst(0.22, 2400, 0, 0.16); playNoiseBurst(0.14, 4200, 0.06, 0.1); playTone(680, 0.12, 'triangle', 0.12, 0.08, 1200); };
  const sfxCardFlip = () => { playNoiseBurst(0.08, 1400, 0, 0.07); playTone(520, 0.1, 'sine', 0.02, 0.06, 860); };
  const sfxDuplicate = () => { playTone(987.77, 0.1, 'sine', 0, 0.09); playTone(1318.5, 0.16, 'sine', 0.08, 0.09); };
  function sfxReveal(rarity) {
    if (rarity === 'UR') { [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, i) => playTone(f, 0.36, i % 2 === 0 ? 'triangle' : 'sine', i * 0.065, 0.13)); }
    else if (rarity === 'SSR') { [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => playTone(f, 0.3, 'triangle', i * 0.07, 0.12)); }
    else if (rarity === 'SR') { playTone(523.25, 0.16, 'triangle', 0, 0.11); playTone(659.25, 0.18, 'triangle', 0.08, 0.11); playTone(987.77, 0.28, 'sine', 0.16, 0.12); }
    else { playTone(659.25, 0.14, 'sine', 0, 0.09); playTone(880, 0.2, 'sine', 0.09, 0.09); }
  }

  const BGM_MELODY = [523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 0, 440.0, 0, 523.25, 659.25, 783.99, 0, 659.25, 0];
  const BGM_BASS = [130.81, 0, 0, 0, 146.83, 0, 0, 0, 164.81, 0, 0, 0, 130.81, 0, 0, 0];
  function syncBgm() {
    const p = engine.getState().progress;
    const shouldPlay = Boolean(p.audioSettings && p.audioSettings.bgmOn && p.soundOn && !document.hidden);
    if (shouldPlay && !bgmTimer) {
      bgmTimer = window.setInterval(() => {
        const ctx = getAudio();
        if (!ctx) return;
        const note = BGM_MELODY[bgmStep % BGM_MELODY.length];
        const bass = BGM_BASS[bgmStep % BGM_BASS.length];
        if (note) playTone(note, 0.18, 'sine', 0, 0.022);
        if (bass) playTone(bass, 0.34, 'triangle', 0, 0.028);
        bgmStep += 1;
      }, 280);
    } else if (!shouldPlay && bgmTimer) {
      window.clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }
  document.addEventListener('visibilitychange', syncBgm);

  // ==================== 彩纸粒子 ====================
  const confettiCanvas = document.getElementById('confetti-canvas');
  const confettiCtx = confettiCanvas ? confettiCanvas.getContext('2d') : null;
  let particles = [];
  let animId = null;
  function resizeCanvas() {
    if (confettiCanvas) { confettiCanvas.width = window.innerWidth; confettiCanvas.height = window.innerHeight; }
    if (battleFX) battleFX.resize();
    if (activeTracer) activeTracer.resize();
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function launchConfetti(count, colorsOverride) {
    if (!confettiCtx) return;
    const colors = colorsOverride || ['#38bdf8', '#fde047', '#a855f7', '#34d399', '#f472b6', '#ffffff'];
    const cx = window.innerWidth / 2;
    const cy = Math.min(280, window.innerHeight * 0.36);
    for (let i = 0; i < (count || 24); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 3 + Math.random() * 7;
      particles.push({
        x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3.8,
        size: 6 + Math.random() * 6, color: colors[i % colors.length],
        rot: Math.random() * 360, vr: (Math.random() - 0.5) * 14, life: 58 + Math.random() * 22,
      });
    }
    if (!animId) tickConfetti();
  }
  function tickConfetti() {
    if (!confettiCtx) return;
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.19; p.rot += p.vr; p.life -= 1;
      confettiCtx.save(); confettiCtx.translate(p.x, p.y); confettiCtx.rotate((p.rot * Math.PI) / 180);
      confettiCtx.fillStyle = p.color; confettiCtx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
      confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65); confettiCtx.restore();
    }
    animId = particles.length > 0 ? window.requestAnimationFrame(tickConfetti) : null;
  }

  // ==================== 教学 SVG 插画 ====================
  function svgMascot() {
    return `<svg viewBox="0 0 120 120" class="hero-mascot" aria-label="羊城苍穹领航员">
      <defs>
        <radialGradient id="hmGlow" cx="50%" cy="45%" r="52%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#0f172a" stop-opacity="0"/></radialGradient>
        <linearGradient id="hmArmor" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e2e8f0"/><stop offset="50%" stop-color="#2563eb"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="#0b1228" stroke="#38bdf8" stroke-width="3"/>
      <circle cx="60" cy="60" r="50" fill="url(#hmGlow)"/>
      <path d="M22 46 L42 38 L36 74 L14 82 Z" fill="#dc2626" opacity="0.88"/>
      <path d="M40 70 L80 70 L88 100 L32 100 Z" fill="url(#hmArmor)" stroke="#7dd3fc" stroke-width="2"/>
      <circle cx="60" cy="84" r="9" fill="#e0f2fe" stroke="#38bdf8" stroke-width="3"/>
      <circle cx="60" cy="48" r="24" fill="#e2e8f0" stroke="#7dd3fc" stroke-width="2.5"/>
      <path d="M36 44 L60 22 L84 44 Z" fill="#1e3a8a" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="44" y="45" width="32" height="10" rx="5" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/>
      <circle cx="53" cy="50" r="3" fill="#e0f2fe"/><circle cx="67" cy="50" r="3" fill="#e0f2fe"/>
      <circle cx="60" cy="24" r="5" fill="#fbbf24"/>
    </svg>`;
  }

  function svgClock(hour, minute) {
    const hAngle = ((hour % 12) + minute / 60) * 30;
    const mAngle = minute * 6;
    let ticks = '';
    for (let i = 1; i <= 12; i++) {
      const a = ((i * 30 - 90) * Math.PI) / 180;
      ticks += `<text x="${(70 + Math.cos(a) * 46).toFixed(1)}" y="${(74 + Math.sin(a) * 46).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#5e4730">${i}</text>`;
    }
    return `<svg viewBox="0 0 140 140" width="144" height="144" aria-label="钟表">
      <circle cx="70" cy="70" r="62" fill="#fff6e2" stroke="#e5534b" stroke-width="6"/>
      <circle cx="70" cy="70" r="56" fill="#fff" stroke="#f0d9b8" stroke-width="2"/>
      ${ticks}
      <g transform="rotate(${hAngle} 70 70)"><line x1="70" y1="70" x2="70" y2="39" stroke="#e5534b" stroke-width="6.5" stroke-linecap="round"/></g>
      <g transform="rotate(${mAngle} 70 70)"><line x1="70" y1="70" x2="70" y2="26" stroke="#2c7be5" stroke-width="4.5" stroke-linecap="round"/></g>
      <circle cx="70" cy="70" r="5.5" fill="#2b2118"/>
    </svg>`;
  }

  function svgShape3D(id) {
    if (id === 'cube') return `<svg viewBox="0 0 140 120" width="140" height="120"><polygon points="40,40 90,40 90,90 40,90" fill="#ffd97d" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/><polygon points="40,40 62,22 112,22 90,40" fill="#fff0b8" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/><polygon points="90,40 112,22 112,72 90,90" fill="#e6b64c" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/></svg>`;
    if (id === 'cuboid') return `<svg viewBox="0 0 160 120" width="156" height="118"><polygon points="20,46 112,46 112,92 20,92" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/><polygon points="20,46 48,26 140,26 112,46" fill="#d3ecff" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/><polygon points="112,46 140,26 140,72 112,92" fill="#63a8e5" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/></svg>`;
    if (id === 'cylinder') return `<svg viewBox="0 0 140 120" width="136" height="116"><path d="M36,30 L36,88 A34,14 0 0,0 104,88 L104,30 Z" fill="#8ee3c0" stroke="#1b7f5e" stroke-width="3" stroke-linejoin="round"/><ellipse cx="70" cy="30" rx="34" ry="14" fill="#c9f7e3" stroke="#1b7f5e" stroke-width="3"/></svg>`;
    return `<svg viewBox="0 0 140 120" width="136" height="116"><defs><radialGradient id="bGrad" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#ffd5d2"/><stop offset="60%" stop-color="#e5534b"/><stop offset="100%" stop-color="#a82c26"/></radialGradient></defs><circle cx="70" cy="60" r="42" fill="url(#bGrad)" stroke="#9e2a25" stroke-width="3"/><ellipse cx="55" cy="42" rx="11" ry="6" fill="rgba(255,255,255,0.45)" transform="rotate(-28 55 42)"/></svg>`;
  }

  function svgShape2D(id) {
    if (id === 'rect') return `<svg viewBox="0 0 160 110" width="156" height="106"><rect x="18" y="24" width="124" height="64" rx="4" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="4"/></svg>`;
    if (id === 'square') return `<svg viewBox="0 0 120 110" width="120" height="106"><rect x="24" y="18" width="72" height="72" rx="4" fill="#ffd97d" stroke="#b97b1e" stroke-width="4"/></svg>`;
    if (id === 'triangle') return `<svg viewBox="0 0 140 110" width="136" height="106"><polygon points="70,14 122,94 18,94" fill="#ffa8a1" stroke="#c53b34" stroke-width="4" stroke-linejoin="round"/></svg>`;
    if (id === 'circle') return `<svg viewBox="0 0 120 110" width="120" height="106"><circle cx="60" cy="55" r="40" fill="#8ee3c0" stroke="#1b7f5e" stroke-width="4"/></svg>`;
    return `<svg viewBox="0 0 160 110" width="156" height="106"><polygon points="44,24 142,24 116,88 18,88" fill="#d5b8ff" stroke="#6c3fb3" stroke-width="4" stroke-linejoin="round"/></svg>`;
  }

  function svgCroc() {
    return `<svg viewBox="0 0 80 56" class="compare-croc" aria-hidden="true"><path d="M6,28 L66,6 L54,28 L66,50 Z" fill="#32b67a" stroke="#176e47" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="18" r="4.5" fill="#fff"/><circle cx="32" cy="18" r="2.2" fill="#1b2b20"/><path d="M44,19 L49,25 L54,16 M44,37 L49,31 L54,40" fill="none" stroke="#fff" stroke-width="2.5"/></svg>`;
  }

  function svgMathPosition(scene) {
    if (scene === '上') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#e9f6ff"/><rect x="88" y="68" width="24" height="50" fill="#9c6b3b"/><circle cx="100" cy="64" r="34" fill="#52b788"/><text x="100" y="28" text-anchor="middle" font-size="26">🐦</text></svg>`;
    if (scene === '下') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#fff6e6"/><rect x="44" y="54" width="112" height="14" rx="4" fill="#d09c60"/><rect x="52" y="68" width="10" height="50" fill="#b07c44"/><rect x="138" y="68" width="10" height="50" fill="#b07c44"/><text x="100" y="106" text-anchor="middle" font-size="28">🐱</text></svg>`;
    return `<svg viewBox="0 0 220 120" width="220" height="120"><rect x="0" y="0" width="220" height="120" rx="14" fill="#fff7e6"/><text x="48" y="72" text-anchor="middle" font-size="36" opacity="${scene === '左' ? '1' : '0.35'}">🫖</text><text x="110" y="74" text-anchor="middle" font-size="40">🥟</text><text x="172" y="72" text-anchor="middle" font-size="36" opacity="${scene === '右' ? '1' : '0.35'}">🥧</text><text x="48" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">茶壶</text><text x="110" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">蒸笼</text><text x="172" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">蛋挞</text></svg>`;
  }

  function svgRoomPrep(scene) {
    if (scene === 'in') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><rect x="64" y="54" width="72" height="58" rx="6" fill="#d9a566" stroke="#8f6330" stroke-width="3"/><text x="100" y="88" text-anchor="middle" font-size="30">🐱</text><rect x="60" y="74" width="80" height="40" rx="4" fill="#e6b87d" stroke="#8f6330" stroke-width="3" opacity="0.9"/></svg>`;
    if (scene === 'on') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><rect x="44" y="64" width="112" height="14" rx="4" fill="#c99557" stroke="#8a5f2e" stroke-width="2.5"/><rect x="52" y="78" width="10" height="40" fill="#a8763e"/><rect x="138" y="78" width="10" height="40" fill="#a8763e"/><text x="100" y="58" text-anchor="middle" font-size="32">📘</text></svg>`;
    if (scene === 'under') return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><rect x="44" y="48" width="112" height="14" rx="4" fill="#c99557" stroke="#8a5f2e" stroke-width="2.5"/><rect x="52" y="62" width="10" height="54" fill="#a8763e"/><rect x="138" y="62" width="10" height="54" fill="#a8763e"/><text x="100" y="106" text-anchor="middle" font-size="30">⚽</text></svg>`;
    return `<svg viewBox="0 0 200 130" width="210" height="136"><rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/><text x="122" y="64" text-anchor="middle" font-size="34">🎒</text><rect x="66" y="46" width="58" height="68" rx="6" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="3"/><rect x="58" y="88" width="74" height="12" rx="4" fill="#63a8e5" stroke="#2b6cb0" stroke-width="2.5"/></svg>`;
  }

  // ==================== 工具函数 ====================
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  const badgeById = (id) => DATA.BALANCE.badges.find((b) => b.id === id);
  const unitById = (id) => DATA.UNITS.find((u) => u.id === id);
  const cardById = (id) => DATA.CARDS.find((c) => c.id === id);
  const seriesById = (id) => DATA.CARD_SERIES.find((s) => s.id === id);
  const semById = (id) => DATA.SEMESTERS.find((s) => s.id === id);
  const subjById = (id) => DATA.SUBJECTS.find((s) => s.id === id);
  const ownedCardCount = (p) => DATA.CARDS.filter((c) => (p.cards && p.cards[c.id]) > 0).length;
  const persist = () => writeSave(engine.serialize());
  const starsText = (n) => Array.from({ length: 3 }, (_, i) => (i < n ? '⭐' : '☆')).join('');

  function clearTimers() {
    if (mathAnimTimer) { window.clearInterval(mathAnimTimer); mathAnimTimer = null; }
    mathAnimPlaying = false;
  }

  function cleanupSpeechRec() {
    if (speakFallbackTimer) { window.clearTimeout(speakFallbackTimer); speakFallbackTimer = null; }
    if (activeRecognition) {
      try { activeRecognition.abort(); } catch (_e) {}
      activeRecognition = null;
    }
  }

  function destroyActiveTracer() {
    if (activeTracer) { activeTracer.destroy(); activeTracer = null; }
  }

  function clearToast() {
    toastText = '';
    if (toastTimer) { window.clearTimeout(toastTimer); toastTimer = null; }
  }

  function showToast(msg) {
    toastText = msg;
    if (toastTimer) window.clearTimeout(toastTimer);
    render();
    toastTimer = window.setTimeout(() => { toastText = ''; toastTimer = null; render(); }, 2600);
  }

  function sumStats(units, unitStats) {
    let earned = 0, done = 0;
    for (const u of units) {
      const st = unitStats && unitStats[u.id];
      if (st && st.stars > 0) { earned += st.stars; done += 1; }
    }
    return { earned, done, total: units.length, maxStars: units.length * 3 };
  }

  function startMathAnimAutoPlay() {
    clearTimers();
    mathAnimStep = 0;
    mathAnimPlaying = true;
    render();
    mathAnimTimer = window.setInterval(() => {
      mathAnimStep += 1;
      if (mathAnimStep >= 2) {
        mathAnimStep = 2;
        clearTimers();
      }
      render();
    }, 1100);
  }

  // ==================== 顶部导航栏 ====================
  function renderTopBar(state) {
    const p = state.progress;
    const streak = state.run ? state.run.streak : 0;
    const owned = ownedCardCount(p);
    return `
      <header class="topbar">
        <button class="topbar-brand" data-action="nav-brand" title="回到首页大厅">
          <span>⚡</span><span>羊城超能特训营</span>
        </button>
        <div class="topbar-stats">
          <button class="pill coin-pill" data-action="open-album" title="打开奖品卡册与盲盒">
            <span>🪙 ${p.coins}</span>
            <span class="sep">|</span>
            <span>🃏 ${owned}/${DATA.CARDS.length}</span>
          </button>
          <span class="pill">⭐ ${p.totalStars}</span>
          ${streak >= 2 ? `<span class="pill streak">🔥 ${streak}</span>` : ''}
          <button class="icon-btn" data-action="open-audio" title="配音与音效设置" aria-label="配音与音效设置">🎧</button>
          <button class="icon-btn" data-action="open-parent" title="家长看板" aria-label="家长看板">👨‍👩‍👧</button>
          ${state.phase === 'playing' && !lessonView ? `<button class="icon-btn" data-action="pause" aria-label="暂停">⏸</button>` : ''}
        </div>
      </header>
    `;
  }

  function renderResumeBanner() {
    if (!pendingResumeSnapshot) return '';
    const ar = pendingResumeSnapshot.activeRun;
    const title = ar.unitId ? ((unitById(ar.unitId) || {}).title || '') : (MODE_META[ar.mode] ? MODE_META[ar.mode].name : '');
    return `<div class="resume-banner">
      <div>
        <strong>还有一局「${esc(title)}」没做完</strong>
        <div style="font-size:12px;color:#fcd34d;">第 ${ar.index + 1} / ${ar.deck.length} 题</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn-primary btn-sm" data-action="resume-saved">继续闯关</button>
        <button class="btn-secondary btn-sm" data-action="discard-saved">重开</button>
      </div>
    </div>`;
  }

  // ==================== Step 1: 年级选择 ====================
  function renderGradeStep(state) {
    const p = state.progress;
    const g1Stat = sumStats(engine.getUnitsFor(1, 'all', 'all'), p.unitStats);
    const lastSem = semById(p.semester) || DATA.SEMESTERS[0];
    const lastSubj = subjById(p.subject) || DATA.SUBJECTS[0];

    const gradeCards = DATA.GRADES.map((g) => {
      if (g.unlocked) {
        return `
          <button class="grade-card unlocked" data-action="pick-grade" data-grade="${g.id}">
            <div class="grade-top">
              <span class="grade-icon">${g.icon}</span>
              <span class="grade-status live">已开启</span>
            </div>
            <div class="grade-title">${esc(g.label)}</div>
            <div class="grade-sub">${esc(g.sub)}</div>
            <div class="grade-progress">
              <span>✨ 已点亮 ${g1Stat.done}/${g1Stat.total}</span>
              <span>⭐ ${g1Stat.earned}/${g1Stat.maxStars}</span>
            </div>
            <div class="grade-cta">进入星际课堂 ➜</div>
          </button>`;
      }
      return `
        <button class="grade-card locked" data-action="locked-grade" data-label="${esc(g.label)}" aria-disabled="true">
          <div class="grade-top">
            <span class="grade-icon">${g.icon}</span>
            <span class="grade-status soon">即将上线</span>
          </div>
          <div class="grade-title">${esc(g.label)}</div>
          <div class="grade-sub">新教材闯关制作中</div>
        </button>`;
    }).join('');

    const quickResume = (p.unitStats && Object.keys(p.unitStats).length > 0) || p.totalAnswered > 0
      ? `<button class="shortcut-pill" data-action="jump-last">回到上次：一年级 · ${esc(lastSem.short)} · ${lastSubj.icon} ${esc(lastSubj.name)} ➜</button>`
      : '';

    const badgesHtml = DATA.BALANCE.badges
      .map((b) => `<div class="badge-item ${p.badges.includes(b.id) ? 'unlocked' : 'locked'}" title="${esc(b.desc)}"><span class="badge-icon">${b.icon}</span><span class="badge-name">${esc(b.name)}</span></div>`)
      .join('');

    return `
      <section class="hero v5-hero">
        ${svgMascot()}
        <div class="hero-copy">
          <div class="hero-kicker">v6 NPC 任务带飞 · 多宇宙竞技场</div>
          <h1>羊城超能特训营 · 知识大乱斗</h1>
          <p>紫晶灭建国 · 三角洲撤离 · 潮流蛋仔派 · 植物保卫战！边打边学直接封神，全场MVP就是你！</p>
          <div class="curriculum-tags">
            <span class="tag-chip">📕 拼音拼读 + 田字格</span>
            <span class="tag-chip">📗 7大原理动画</span>
            <span class="tag-chip">📘 口语跟读 + 四线三格</span>
          </div>
          ${quickResume}
        </div>
      </section>
      ${renderResumeBanner()}
      ${renderNpcForView(state, 'bar', 'home')}
      <div class="step-heading">
        <span class="step-badge">第 1 步</span>
        <h2>选择年级上号</h2>
      </div>
      <div class="grade-grid">${gradeCards}</div>
      <section class="promo-strip" data-action="open-gacha">
        <div class="promo-left">
          <span class="promo-icons">🥚⚡🛰️🌱</span>
          <div>
            <strong>全息盲盒卡册（${ownedCardCount(p)}/${DATA.CARDS.length}）</strong>
            <div class="promo-sub">当前拥有 <b>${p.coins}</b> 闯关币 · 强化 12/16 题额外多得 +15/+35 币！</div>
          </div>
        </div>
        <span class="promo-btn">${p.coins >= DATA.BALANCE.economy.singlePackCost ? '开空投盲盒 ➜' : '逛逛卡册 ➜'}</span>
      </section>
      <section class="mini-badges">
        <div class="section-label" style="margin:0 0 10px;">🏅 我的超能荣耀徽章（${p.badges.length} / ${DATA.BALANCE.badges.length}）</div>
        <div class="badge-grid">${badgesHtml}</div>
      </section>
    `;
  }

  // ==================== Step 2: 学期选择 ====================
  function renderSemesterStep(state) {
    const p = state.progress;
    const semCards = DATA.SEMESTERS.map((s) => {
      const units = engine.getUnitsFor(1, s.id, 'all');
      const st = sumStats(units, p.unitStats);
      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      return `
        <button class="big-choice-card sem-${s.id} ${p.semester === s.id ? 'remembered' : ''}" data-action="pick-sem" data-sem="${s.id}">
          <div class="choice-top">
            <span class="choice-icon">${s.icon}</span>
            <span class="choice-pill">${st.total} 个单元</span>
          </div>
          <div class="choice-title">${esc(s.label)}</div>
          <div class="choice-desc">${esc(s.desc)}</div>
          <div class="choice-bar"><div class="choice-bar-fill" style="width:${pct}%"></div></div>
          <div class="choice-foot">
            <span>已点亮 ${st.done}/${st.total} 单元</span>
            <span>⭐ ${st.earned}/${st.maxStars}</span>
          </div>
          <div class="choice-cta">选择学期 ➜</div>
        </button>`;
    }).join('');

    return `
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">一年级</span>
      </nav>
      <div class="step-heading"><span class="step-badge">第 2 步</span><h2>选择上 / 下学期</h2></div>
      ${renderNpcForView(state, 'compact', 'sem')}
      <div class="semester-grid">${semCards}</div>
      <div class="step-hint-card">
        <span>⚡ 升级玩法：</span>
        <span>每个单元现在都有 <b>① 学原理 → ② 学方法 → ③ 闯关练</b> 三阶体验，答对触发英雄光束对波特效！</span>
      </div>
    `;
  }

  // ==================== Step 3: 独立科目选择 ====================
  function renderSubjectStep(state) {
    const p = state.progress;
    const sem = semById(p.semester) || DATA.SEMESTERS[0];

    const subjCards = DATA.SUBJECTS.map((sub) => {
      const units = engine.getUnitsFor(1, sem.id, sub.id);
      const st = sumStats(units, p.unitStats);
      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      const extraCount = units.filter((u) => u.isExtra).length;
      const note =
        sub.id === 'en' && sem.id === '1B' ? '已核实核心 U3–U6（U1–U2 待补）'
          : extraCount > 0 ? `含 ${extraCount} 个趣味拓展单元` : `${st.total} 个教材同步单元`;

      return `
        <button class="subject-card theme-${sub.theme}" data-action="pick-subj" data-subj="${sub.id}">
          <div class="subj-card-head">
            <span class="subj-card-icon">${sub.icon}</span>
            <span class="subj-version">${esc(sub.textbook)}</span>
          </div>
          <div class="subj-card-name">${esc(sub.name)}</div>
          <div class="subj-card-tagline">${esc(sub.tagline)}</div>
          <div class="subj-card-note">${esc(note)}</div>
          <div class="choice-bar"><div class="choice-bar-fill" style="width:${pct}%"></div></div>
          <div class="choice-foot"><span>已点亮 ${st.done}/${st.total}</span><span>⭐ ${st.earned}/${st.maxStars}</span></div>
          <div class="subj-card-cta">进入${esc(sub.name)}单元 ➜</div>
        </button>`;
    }).join('');

    return `
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <button class="crumb-btn" data-action="nav-to" data-step="semester">一年级</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">${esc(sem.short)}</span>
      </nav>
      <div class="step-heading"><span class="step-badge">第 3 步</span><h2>选择独立科目（${esc(sem.label)}）</h2></div>
      ${renderNpcForView(state, 'compact', 'subj')}
      <div class="subject-grid">${subjCards}</div>
      <div class="mix-strip">
        <div>
          <strong>🐐 想来一局跨学科 Boss 挑战？</strong>
          <div style="font-size:12px;color:var(--gz-sub);">${esc(sem.short)}语数英随机轮流上桌，不含拓展钟表</div>
        </div>
        <button class="btn-secondary btn-sm" data-action="start-mode" data-mode="mix">全科随机挑战</button>
      </div>
    `;
  }

  // ==================== Step 4: 专属单元列表（含强化题量 + 专项操练栏） ====================
  function renderUnitsStep(state) {
    const p = state.progress;
    const sem = semById(p.semester) || DATA.SEMESTERS[0];
    const subj = subjById(p.subject) || DATA.SUBJECTS[0];
    const units = engine.getUnitsFor(1, sem.id, subj.id);
    const st = sumStats(units, p.unitStats);
    const curLen = p.practiceLength || 12;

    const semSwitch = DATA.SEMESTERS.map(
      (s) => `<button class="quick-pill ${sem.id === s.id ? 'active' : ''}" data-action="switch-sem" data-sem="${s.id}">${s.icon} ${esc(s.short)}</button>`
    ).join('');
    const subjSwitch = DATA.SUBJECTS.map(
      (s) => `<button class="quick-pill subj-${s.id} ${subj.id === s.id ? 'active' : ''}" data-action="switch-subj" data-subj="${s.id}">${s.icon} ${esc(s.name)}</button>`
    ).join('');

    const lenButtons = DATA.BALANCE.practiceLengths
      .map((pl) => `
        <button class="diff-btn len-btn ${curLen === pl.id ? 'active' : ''}" data-action="set-length" data-len="${pl.id}">
          <span class="diff-name">${esc(pl.label)}</span>
          <span class="diff-desc">${pl.bonusCoins > 0 ? `+${pl.bonusCoins} 币奖励` : esc(pl.desc)}</span>
        </button>`)
      .join('');

    // Subject-specific drill strip
    let drillStrip = '';
    if (subj.id === 'cn') {
      drillStrip = `
        <div class="drill-strip">
          <span class="drill-lbl">🎯 语文专项操练：</span>
          <button class="drill-btn" data-action="open-drill" data-drill="cn_blend">🔤 拼音拼读工坊</button>
          <button class="drill-btn" data-action="open-drill" data-drill="cn_trace">✍️ 田字格写字</button>
        </div>`;
    } else if (subj.id === 'math') {
      drillStrip = `
        <div class="drill-strip">
          <span class="drill-lbl">🎬 数学原理实验室：</span>
          <button class="drill-btn math" data-action="open-drill" data-drill="math_lab">✨ 打开 7 大原理动画演示</button>
        </div>`;
    } else {
      drillStrip = `
        <div class="drill-strip">
          <span class="drill-lbl">🎯 英语专项操练：</span>
          <button class="drill-btn en" data-action="open-drill" data-drill="en_speak">🎤 口语跟读角</button>
          <button class="drill-btn en" data-action="open-drill" data-drill="en_trace">✍️ 四线三格写字母</button>
        </div>`;
    }

    const unitCardsHtml = units.map((u) => {
      const us = p.unitStats && p.unitStats[u.id];
      const stars = us ? us.stars : 0;
      const isCleared = stars >= 1;
      return `
        <button class="unit-card ${u.subject} ${u.isExtra ? 'extra' : ''} ${isCleared ? 'cleared' : ''}" data-action="open-unit-lesson" data-unit="${u.id}">
          <div class="unit-top">
            <span class="unit-code-group">
              <span class="unit-code">${esc(u.code)}</span>
              ${u.isExtra ? `<span class="extra-badge">拓展</span>` : ''}
            </span>
            <span class="unit-stars">${starsText(stars)}</span>
          </div>
          <div class="unit-title"><span>${u.icon}</span><span>${esc(u.title)}</span></div>
          <div class="unit-desc">${esc(u.desc)}</div>
          <div class="unit-foot">
            <span>${isCleared ? `最佳 ${us.bestAccuracy}%` : '学原理→学方法→闯关'}</span>
            <span class="unit-go">出战 ➜</span>
          </div>
        </button>`;
    }).join('');

    const enNotice = subj.id === 'en' && sem.id === '1B'
      ? `<div class="step-hint-card" style="margin-top:12px;"><span>📝 说明：</span><span>广州出版社《英语口语》下册 Unit 1–2 公开目录暂未核实到精确标题，未作编造；当前收录已核实核心单元 U3–U6。</span></div>`
      : '';

    return `
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <button class="crumb-btn" data-action="nav-to" data-step="semester">一年级</button>
        <span class="crumb-sep">›</span>
        <button class="crumb-btn" data-action="nav-to" data-step="subject">${esc(sem.short)}</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">${subj.icon} ${esc(subj.name)}</span>
      </nav>
      <section class="unit-hero theme-${subj.theme}">
        <div class="unit-hero-main">
          <span class="unit-hero-icon">${subj.icon}</span>
          <div>
            <div class="unit-hero-version">${esc(subj.textbook)} · 一年级${esc(sem.label)}</div>
            <h2>${esc(subj.name)}专属单元（${st.done}/${st.total} 已点亮）</h2>
          </div>
        </div>
        <button class="btn-primary btn-sm" data-action="start-mode" data-mode="${subj.id}">本学科 ${curLen}题 闯关</button>
      </section>
      <div class="quick-switch-bar">
        <div class="quick-group">${subjSwitch}</div>
        <div class="quick-group">${semSwitch}</div>
      </div>
      ${drillStrip}
      ${renderNpcForView(state, 'compact', 'units')}
      <div class="diff-row">${lenButtons}</div>
      <div class="unit-grid">${unitCardsHtml}</div>
      ${enNotice}
    `;
  }

  // ==================== 三阶教学剧场：① 学原理 → ② 学方法 → ③ 闯关练 ====================
  function renderLessonStepper(activeStep) {
    const steps = [
      { id: 'principle', label: '学原理' },
      { id: 'method', label: '学方法' },
      { id: 'practice', label: '闯关练' },
    ];
    const order = ['principle', 'method', 'practice'];
    const curIdx = order.indexOf(activeStep);
    return `
      <div class="lesson-stepper" role="navigation" aria-label="学习阶段">
        ${steps.map((s, i) => `
          <div class="ls-item ${i === curIdx ? 'active' : i < curIdx ? 'done' : ''}">
            <span class="ls-dot">${i < curIdx ? '✓' : i + 1}</span>
            <span class="ls-label">${s.label}</span>
          </div>
        `).join('<span class="ls-line"></span>')}
      </div>`;
  }

  function renderPrincipleVisual(visualKey) {
    if (visualKey === 'make10') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[0].anim, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'break10') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[1].anim, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'bonds') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[2].anim, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'frog_line') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[3].anim, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'abacus') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[4].anim, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'shape_3d') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[5].anim, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'shape_2d') return PRACTICE_MOD.renderMathAnimHtml({ type: 'shape_demo', dim: '2d', shapeId: 'triangle', name: '三角形', feature: '3 条直边 + 3 个尖尖的角', rollable: '稳固牢靠！' }, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'shop') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[6].anim, lessonAnimStep, { hideAnswer: false });
    if (visualKey === 'tenframe') return `<div class="tenframe-area"><div class="steamer full-ten">${Array.from({ length: 10 }, (_, i) => `<div class="slot ${i < 7 ? 'filled-a' : 'filled-b'}">${i < 7 ? '🥟' : '🍓'}</div>`).join('')}</div></div>`;
    if (visualKey === 'clock') return svgClock(3, 30);
    if (visualKey === 'math_pos') return svgMathPosition('左');
    if (visualKey === 'cn_blend_demo') {
      return PRACTICE_MOD.renderBlendStageHtml(
        { initial: 'b', final: 'a', toneFinal: 'ā', syllable: 'bā', char: '八', word: '八个', emoji: '8️⃣', tip: '点「拼一拼！」感受声母韵母能量碰撞！' },
        Object.assign({}, blendState, { showResult: true })
      );
    }
    if (visualKey === 'cn_qing') {
      return `<div class="principle-cards">
        <div class="pc-chip"><b>氵+ 青 = 清</b><span>河水清清</span></div>
        <div class="pc-chip"><b>日 + 青 = 晴</b><span>天气晴朗</span></div>
        <div class="pc-chip"><b>讠+ 青 = 请</b><span>请问你好</span></div>
        <div class="pc-chip"><b>忄+ 青 = 情</b><span>好心情</span></div>
      </div>`;
    }
    if (visualKey === 'cn_combo') {
      return `<div class="principle-cards">
        <div class="pc-chip"><b>日 + 月 = 明</b><span>日月同辉</span></div>
        <div class="pc-chip"><b>人+人+人 = 众</b><span>人山人海</span></div>
        <div class="pc-chip"><b>木 + 木 = 林</b><span>双木成林</span></div>
      </div>`;
    }
    if (visualKey === 'en_prep_demo') return svgRoomPrep('on');
    if (visualKey === 'en_fourline') {
      return `<div class="fourline-preview">
        <div class="fl-line blue"><span>顶线 Top</span></div>
        <div class="fl-line dashed"><span>中线 Mid</span></div>
        <div class="fl-line red"><span>基线 Base</span></div>
        <div class="fl-line blue"><span>底线 Bottom</span></div>
        <div class="fl-word">Aa · Bb · hi</div>
      </div>`;
    }
    return `<div class="principle-badge-hero">⚡ 观察规律 → 掌握方法 → 光速破盾！</div>`;
  }

  function renderLessonTheater(state) {
    const lesson = engine.getLessonFor(lessonView.unitId);
    if (!lesson) { lessonView = null; return renderHomeRouter(state); }
    const u = lesson.unit;
    const curLen = state.progress.practiceLength || 12;

    if (lessonView.step === 'principle') {
      return `
          <section class="lesson-card">
          ${renderLessonStepper('principle')}
          ${renderNpcForView(state, 'compact', 'lesson_p')}
          <div class="lesson-head">
            <div>
              <span class="q-tag ${u.subject}">${esc(u.code)} · ${esc(u.title)}</span>
              <h2>⚡ 原理舱：${esc(lesson.principle.title)}</h2>
            </div>
            <button class="icon-btn" data-action="lesson-speak">🔊 听讲解</button>
          </div>
          <p class="lesson-summary">${esc(lesson.principle.summary)}</p>
          <div class="lesson-visual-box">${renderPrincipleVisual(lesson.principle.visual)}</div>
          <div class="lesson-actions">
            <button class="btn-secondary btn-sm" data-action="lesson-close">← 返回</button>
            <button class="btn-ghost btn-sm" data-action="lesson-skip">跳过直接练 ⏭</button>
            <button class="btn-primary" data-action="lesson-to-method">懂原理啦！学方法 ➜</button>
          </div>
        </section>
      `;
    }

    // Method step
    const mIdx = Math.min(lesson.method.steps.length - 1, lessonView.methodIdx || 0);
    const stepsHtml = lesson.method.steps.map((txt, i) => `
      <button type="button" class="method-step-card ${i === mIdx ? 'active' : i < mIdx ? 'done' : ''}" data-action="lesson-method-step" data-idx="${i}">
        <span class="ms-badge">${i < mIdx ? '✓' : i + 1}</span>
        <span class="ms-text">${esc(txt.replace(/^[①②③④⑤]\s*/, ''))}</span>
      </button>
    `).join('');

    return `
      <section class="lesson-card">
        ${renderLessonStepper('method')}
        ${renderNpcForView(state, 'compact', 'lesson_m')}
        <div class="lesson-head">
          <div>
            <span class="q-tag ${u.subject}">${esc(u.code)} · 核心秘籍</span>
            <h2>🛠️ 通关方法：${esc(lesson.method.rule)}</h2>
          </div>
          <button class="icon-btn" data-action="lesson-speak">🔊 读口诀</button>
        </div>
        <div class="method-steps-list">${stepsHtml}</div>
        <div class="lesson-tip-bar">💡 秘籍：点击每张卡点亮能量，准备好了直接开干拿捏对面！（本局 ${curLen} 题强化）</div>
        <div class="lesson-actions">
          <button class="btn-secondary btn-sm" data-action="lesson-back-principle">← 回看原理</button>
          <button class="btn-ghost btn-sm" data-action="lesson-skip">跳过直接练 ⏭</button>
          <button class="btn-primary" data-action="lesson-start-practice">🚀 出战闯关（${curLen}题）</button>
        </div>
      </section>
    `;
  }

  // ==================== 数学/英语互动视觉 ====================
  function renderMathVisual(q) {
    const v = q.visual;
    if (!v) return '';
    if (v.type === 'tenframe') {
      const cap = v.target === 5 ? 5 : 10;
      let slots = '';
      for (let i = 0; i < cap; i++) {
        if (i < v.a) slots += `<div class="slot filled-a">🥟</div>`;
        else if (i < v.a + v.b) slots += `<div class="slot filled-b">🍓</div>`;
        else slots += `<div class="slot"></div>`;
      }
      return `<div class="tenframe-area"><div class="steamer ${v.a + v.b === cap ? 'full-ten' : ''}">${slots}</div></div>`;
    }
    if (v.type === 'make10') {
      const moved = Math.min(make10Moved, v.need);
      const isFull = v.a + moved === 10;
      let slots = '';
      for (let i = 0; i < 10; i++) {
        if (i < v.a) slots += `<div class="slot filled-a">🥟</div>`;
        else if (i < v.a + moved) slots += `<div class="slot filled-b">🍓</div>`;
        else slots += `<div class="slot"></div>`;
      }
      const left = v.b - moved;
      let pile = '';
      for (let i = 0; i < left; i++) pile += `<button class="tap-dot" data-action="move-one">🍓</button>`;
      const note = isFull ? `✨ 蒸笼凑满 10 啦！右边剩 ${left}，10 + ${left}！` : `👆 点右边🍓放进蒸笼凑满 10（还差 ${v.need - moved} 个）`;
      return `<div class="tenframe-area"><div class="tenframe-row"><div class="steamer ${isFull ? 'full-ten' : ''}">${slots}</div>${left > 0 ? `<div class="dot-pile">${pile}</div>` : ''}</div><div class="helper-note">${note}</div></div>`;
    }
    if (v.type === 'takeaway') {
      let dots = '';
      for (let i = 0; i < v.a; i++) dots += `<span class="tap-dot ${i >= v.a - v.b ? 'dim' : ''}" style="cursor:default;">🥟</span>`;
      return `<div class="dot-pile" style="max-width:340px;">${dots}</div>`;
    }
    if (v.type === 'compare') return `<div class="compare-visual"><div class="compare-box">${v.left}</div>${svgCroc()}<div class="compare-box">${v.right}</div></div>`;
    if (v.type === 'placevalue') {
      const tb = Array.from({ length: Math.min(9, v.tens) }, () => `<span class="bead tens"></span>`).join('');
      const ob = Array.from({ length: Math.min(9, v.ones) }, () => `<span class="bead ones"></span>`).join('');
      return `<div class="abacus"><div class="abacus-col"><div class="abacus-rod">${tb}</div><span class="abacus-lbl">十位（${v.tens}）</span></div><div class="abacus-col"><div class="abacus-rod">${ob}</div><span class="abacus-lbl">个位（${v.ones}）</span></div></div>`;
    }
    if (v.type === 'column') {
      const t1 = Math.floor(v.a / 10), o1 = v.a % 10;
      const t2 = Math.floor(v.b / 10), o2 = v.b % 10;
      return `<div class="col-math"><span></span><span>${t1}</span><span>${o1}</span><span>${v.op}</span><span>${t2}</span><span>${o2}</span><span class="line"></span><span></span><span>?</span><span>?</span></div>`;
    }
    if (v.type === 'shop') {
      return `<div class="shop-stage"><div class="shop-tag"><div style="font-size:38px;">${v.item.emoji}</div><div style="font-size:14px;font-weight:900;">${esc(v.item.name)} · ${v.item.price}元</div></div><span style="font-size:20px;font-weight:900;">← 付款</span><div class="shop-bill">💴 ${v.pay} 元</div></div>`;
    }
    if (v.type === 'position') return svgMathPosition(v.scene);
    if (v.type === 'room_prep') return svgRoomPrep(v.scene);
    if (v.type === 'clock') return svgClock(v.hour, v.minute);
    if (v.type === 'shape3d') return svgShape3D(v.shapeId);
    if (v.type === 'shape2d') return svgShape2D(v.shapeId);
    return '';
  }

  function renderTraceWidget(trace) {
    const isFour = trace.mode === 'fourline';
    return `
      <div class="trace-pad-wrap ${isFour ? 'fourline' : 'tianzige'}">
        <div class="trace-meta">
          <span class="trace-char-info">
            ${trace.pinyin ? `<b>${esc(trace.pinyin)}</b> · ` : ''}${trace.strokes ? `共 <b>${trace.strokes}</b> 画` : esc(trace.zh || '字母临摹')}
          </span>
          <span class="trace-tip-text">${esc(trace.tip || '')}</span>
        </div>
        <div class="trace-canvas-box">
          <canvas id="trace-canvas" class="${isFour ? 'fourline-canvas' : 'tianzige-canvas'}"></canvas>
        </div>
        <div class="trace-toolbar">
          <button type="button" class="btn-mini" data-action="trace-undo">↩ 撤销</button>
          <button type="button" class="btn-mini" data-action="trace-clear">🧹 重写</button>
          <button type="button" class="btn-mini" data-action="trace-toggle-guide">${traceShowGuide ? '👁 隐藏范字' : '👁 显示范字'}</button>
          <button type="button" class="btn-mini" data-action="speak">🔊 朗读</button>
        </div>
      </div>
    `;
  }

  // ==================== 答题界面（含互动拼读/手写/口语/数学动画） ====================
  function renderPlaying(state) {
    const r = state.run;
    const q = r.currentQuestion;
    if (!q) return renderHomeRouter(state);
    const pct = Math.min(100, Math.round((r.index / Math.max(1, r.total)) * 100));
    const fb = r.lastFeedback;
    const meta = r.unitId ? unitById(r.unitId) : null;
    const headerLabel = meta ? `${meta.icon} ${meta.code} ${meta.title}` : `${MODE_META[r.mode].icon} ${MODE_META[r.mode].name}`;

    // Stage body
    let stageInner = '';
    if (q.kind === 'cn_blend' && q.blend) {
      stageInner = PRACTICE_MOD.renderBlendStageHtml(q.blend, Object.assign({}, blendState, { showResult: Boolean(fb) }));
    } else if ((q.kind === 'cn_trace' || q.kind === 'en_trace') && q.trace) {
      stageInner = renderTraceWidget(q.trace);
    } else if (q.kind === 'en_speak' && q.speakItem) {
      stageInner = PRACTICE_MOD.renderSpeakStageHtml(q.speakItem, speakState);
    } else {
      stageInner = `
        ${q.colorSwatch ? `<div class="color-swatch-big" style="background:${esc(q.colorSwatch)};"></div>` : q.emoji && !q.visual ? `<div class="q-emoji-big">${q.emoji}</div>` : ''}
        ${q.visual ? renderMathVisual(q) : ''}
        ${q.bigDisplay ? `<div class="q-big-text ${q.isPoem ? 'poem' : ''}">${esc(q.bigDisplay)}</div>` : ''}
      `;
    }

    // Math pre-answer hint animation toggle button + panel
    const mathHintToggle = q.mathAnim && !fb
      ? `<div class="math-anim-toggle-row">
          <button type="button" class="btn-anim-hint ${mathAnimOpen ? 'open' : ''}" data-action="toggle-math-anim">
            ${mathAnimOpen ? '🙈 收起动画提示' : '💡 动画讲一讲'}
          </button>
        </div>`
      : '';
    const mathHintPanel = q.mathAnim && !fb && mathAnimOpen
      ? PRACTICE_MOD.renderMathAnimHtml(q.mathAnim, mathAnimStep, { hideAnswer: true, isPlaying: mathAnimPlaying })
      : '';

    // Options or interactive submit button
    let actionArea = '';
    if (q.kind === 'cn_trace' || q.kind === 'en_trace') {
      actionArea = !fb
        ? `<div class="interactive-submit-row">
            <button type="button" class="btn-primary btn-trace-done ${traceHasInk ? 'ready' : ''}" data-action="trace-done" ${traceHasInk ? '' : 'disabled'}>
              ${traceHasInk ? '✨ 写好啦！发射能量！' : '✍️ 请先在格子里写一写'}
            </button>
          </div>`
        : '';
    } else if (q.kind === 'en_speak') {
      actionArea = '';
    } else {
      const optsHtml = q.options
        .map((opt, idx) => {
          let cls = 'opt-btn';
          if (q.subject === 'en') cls += ' balloon';
          if (fb) {
            if (String(opt.value) === String(fb.answer)) cls += ' correct';
            else if (String(opt.value) === String(fb.chosen) && !fb.correct) cls += ' wrong';
          }
          return `<button class="${cls}" data-action="answer" data-idx="${idx}" data-value="${esc(opt.value)}" ${opt.speak ? `data-opt-speak="${esc(opt.speak)}"` : ''} ${fb ? 'disabled' : ''}>
            ${opt.swatch ? `<span class="opt-swatch" style="background:${esc(opt.swatch)};"></span>` : ''}
            <span>${esc(opt.label)}</span>
          </button>`;
        })
        .join('');
      actionArea = `<div class="options-grid">${optsHtml}</div>`;
    }

    const fbMathAnim = fb && q.mathAnim
      ? PRACTICE_MOD.renderMathAnimHtml(q.mathAnim, mathAnimStep, { hideAnswer: false, isPlaying: mathAnimPlaying })
      : '';

    const feedbackHtml = fb
      ? `<div class="feedback-panel ${fb.correct ? 'ok' : 'try'}">
          <div class="feedback-title">
            <span>${fb.correct ? (fb.reward ? fb.reward.emoji : '🌟') : '🛡️'}</span>
            <span>${esc(fb.praise)}</span>
            ${fb.correct ? `<span class="pill">+${fb.starsGained}⭐${fb.comboBonus ? ' 连击!' : ''}</span>` : ''}
          </div>
          <div class="feedback-hint">${fb.correct ? (fb.reward ? `补给一笼「${esc(fb.reward.name)}」！ ` : '') : (q.interactive ? '' : `正确答案是「${esc(fb.answer)}」，待会再战一次！ `)}${esc(fb.hint)}</div>
          ${fbMathAnim}
          ${fb.newBadges && fb.newBadges.length ? `<div style="font-size:13px;font-weight:800;color:#fcd34d;">🎉 解锁徽章：${fb.newBadges.map((id) => { const b = badgeById(id); return b ? `${b.icon} ${b.name}` : id; }).join('、')}</div>` : ''}
          <button class="btn-primary" data-action="next">${r.index + 1 >= r.total ? '看看战绩与奖励 🏆' : '下一回合 ➜'}</button>
        </div>`
      : '';

    const trayHtml = r.dimsum.length
      ? r.dimsum.map((d) => `<span class="dimsum-icon" title="${esc(d.name)}">${d.emoji}</span>`).join('')
      : `<span style="font-weight:600;opacity:0.75;">答对触发炫酷连击特效 + 高能补给掉落～</span>`;

    return `
      <section class="game-card subj-${q.subject}">
        ${r.unitId ? renderLessonStepper('practice') : ''}
        <div class="progress-wrap">
          <div class="progress-meta">
            <span class="progress-title">${esc(headerLabel)} · ${r.index + 1}/${r.total}</span>
            <span>本局 ⭐ ${r.starsEarned}</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        ${renderNpcForView(state, 'compact', `play_${q.id}`)}
        <div class="question-top">
          <div><span class="q-tag ${q.subject}">${esc(q.tag)}</span>${q.isRetry ? `<span class="q-tag retry">🔁 再战一次</span>` : ''}</div>
          <button class="icon-btn" data-action="speak">🔊 再读</button>
        </div>
        <div class="q-prompt">${esc(q.prompt)}</div>
        <div class="q-stage">${stageInner}</div>
        ${mathHintToggle}
        ${mathHintPanel}
        ${actionArea}
        ${feedbackHtml}
      </section>
      <div class="dimsum-tray"><span>补给托盘：</span>${trayHtml}</div>
    `;
  }

  // ==================== 专项操练独立弹窗（拼读工坊/田字格/数学实验室/口语角/四线三格） ====================
  function getDrillItems(drill) {
    const p = engine.getState().progress;
    const sem = p.semester || '1A';
    const semUnits = new Set(engine.getUnitsFor(1, sem, 'all').map((u) => u.id));
    if (drill === 'cn_blend') {
      const list = DATA.CN_BLEND_BANK.filter((x) => semUnits.has(x.unit));
      return list.length ? list : DATA.CN_BLEND_BANK;
    }
    if (drill === 'cn_trace') {
      const list = DATA.CN_TRACE_BANK.filter((x) => semUnits.has(x.unit));
      return list.length ? list : DATA.CN_TRACE_BANK;
    }
    if (drill === 'math_lab') return MATH_LAB_PRESETS;
    if (drill === 'en_speak') {
      const units = engine.getUnitsFor(1, sem, 'en');
      const items = [];
      units.forEach((u) => {
        const pack = DATA.EN_UNIT_DATA[u.id];
        if (!pack) return;
        pack.words.slice(0, 4).forEach((w) => items.push({ target: w.en, zh: w.zh, emoji: w.emoji }));
        (pack.phrases || []).forEach((ph) => items.push({ target: ph.en, zh: ph.sit.replace(/[？?]/g, ''), emoji: ph.emoji }));
      });
      return items.length ? items : [{ target: 'hello', zh: '你好', emoji: '👋' }];
    }
    if (drill === 'en_trace') {
      const units = engine.getUnitsFor(1, sem, 'en');
      const items = [];
      units.forEach((u) => {
        const pack = DATA.EN_UNIT_DATA[u.id];
        if (!pack) return;
        (pack.trace || []).forEach((t) => {
          const wm = pack.words.find((w) => w.en.toLowerCase() === t.toLowerCase());
          items.push({ target: t, zh: wm ? wm.zh : `${u.code} 字母书写` });
        });
      });
      return items.length ? items : [{ target: 'Aa', zh: '字母练习' }];
    }
    return [];
  }

  function renderDrillModal() {
    if (!drillModal) return '';
    const st = engine.getState();
    const themeId = st.progress.battleTheme || 'titan';
    const brief = NPC_MOD ? NPC_MOD.getMiniGameBriefing(drillModal.type) : null;

    if (drillModal.briefingOpen && brief && NPC_MOD) {
      return `
        <div class="overlay-backdrop" data-action="close-drill-bg">
          <div class="modal-box drill-modal briefing-mode">
            <div class="drill-head">
              <h2>${brief.icon} ${esc(brief.title)} · 课前简报</h2>
              <button class="icon-btn" data-action="close-drill">✕</button>
            </div>
            ${NPC_MOD.renderBriefingCardHtml(drillModal.type, {
              themeId,
              shuffleIdx: npcShuffleSeed,
              animate: npcAnimateNext,
            })}
          </div>
        </div>
      `;
    }

    const items = getDrillItems(drillModal.type);
    const idx = ((drillModal.idx % items.length) + items.length) % items.length;
    const item = items[idx];

    let title = '专项操练';
    let body = '';
    if (drillModal.type === 'cn_blend') {
      title = `🔤 拼音拼读工坊（${idx + 1}/${items.length}）`;
      body = PRACTICE_MOD.renderBlendStageHtml(item, Object.assign({}, blendState, { showResult: true }));
    } else if (drillModal.type === 'cn_trace') {
      title = `✍️ 田字格写字练习（${idx + 1}/${items.length}）`;
      body = renderTraceWidget({ mode: 'tianzige', target: item.char, pinyin: item.pinyin, strokes: item.strokes, tip: item.tip });
    } else if (drillModal.type === 'math_lab') {
      title = `🎬 数学原理动画实验室`;
      const tabs = MATH_LAB_PRESETS.map((pr, i) => `<button type="button" class="lab-tab ${i === idx ? 'active' : ''}" data-action="drill-jump" data-idx="${i}">${esc(pr.label)}</button>`).join('');
      body = `<div class="lab-tabs">${tabs}</div>${PRACTICE_MOD.renderMathAnimHtml(item.anim, mathAnimStep, { hideAnswer: false, isPlaying: mathAnimPlaying })}`;
    } else if (drillModal.type === 'en_speak') {
      title = `🎤 英语口语跟读角（${idx + 1}/${items.length}）`;
      body = PRACTICE_MOD.renderSpeakStageHtml(item, speakState);
    } else if (drillModal.type === 'en_trace') {
      title = `✍️ 英语四线三格写字（${idx + 1}/${items.length}）`;
      body = renderTraceWidget({ mode: 'fourline', target: item.target, zh: item.zh, tip: '对齐第三条红基线，写出漂漂亮亮的英文字母！' });
    }

    return `
      <div class="overlay-backdrop" data-action="close-drill-bg">
        <div class="modal-box drill-modal">
          <div class="drill-head">
            <h2>${title}</h2>
            <div class="drill-head-actions">
              <button type="button" class="btn-revisit-brief" data-action="drill-briefing">📖 再看一遍</button>
              <button class="icon-btn" data-action="close-drill">✕</button>
            </div>
          </div>
          ${body}
          <div class="drill-foot">
            <button class="btn-secondary btn-sm" data-action="drill-prev">← 上一个</button>
            <button class="btn-primary btn-sm" data-action="drill-next">下一个 ➜</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 结算界面 ====================
  function renderSettled(state) {
    const r = state.run;
    const s = r.summary;
    const p = state.progress;
    const unitStars = s.unitStars != null ? s.unitStars : (s.accuracy >= 100 ? 3 : s.accuracy >= 80 ? 2 : s.accuracy >= 60 ? 1 : 0);
    const cb = s.coinBreakdown || { base: s.coinsEarned || 0, combo: 0, lengthBonus: 0, firstClear: 0 };
    const packCost = DATA.BALANCE.economy.singlePackCost;
    const canAfford = p.coins >= packCost;

    const breakdownParts = [`基础 +${cb.base}`];
    if (cb.combo > 0) breakdownParts.push(`连击 +${cb.combo}`);
    if (cb.lengthBonus > 0) breakdownParts.push(`强化题量 +${cb.lengthBonus}`);
    if (cb.firstClear > 0) breakdownParts.push(`首通 +${cb.firstClear}`);

    const historyHtml = p.history
      .map((h, i) => `
        <div class="history-row">
          <span>${i === 0 ? '🆕 ' : ''}${esc(h.unitLabel || (MODE_META[h.mode] ? MODE_META[h.mode].icon + ' ' + MODE_META[h.mode].name : h.mode))}</span>
          <span><strong>${h.correct}/${h.total}</strong>（${h.accuracy}%） · ⭐${h.starsEarned}</span>
        </div>`)
      .join('');

    const rank = engine.getRankForAccuracy ? engine.getRankForAccuracy(s.accuracy) : { tier: 'S', label: '稳稳拿捏', color: '#38bdf8' };
    const th = themeById(p.battleTheme || 'titan');
    const victoryLine = s.accuracy >= 90 ? '全场MVP！这局稳赢，直接起飞！' : s.accuracy >= 70 ? '漂亮胜利！快领空投盲盒！' : '稳住别慌，再来一局直接反杀！';

    return `
      <section class="card-panel">
        <div class="rank-badge-wrap" style="--rank-color:${rank.color};">
          <span class="rank-tier">${esc(rank.tier)}</span>
          <span class="rank-label">${esc(rank.label)}</span>
        </div>
        ${r.unitId ? `<div style="font-size:28px;margin-top:6px;">${starsText(unitStars)}</div>` : ''}
        <h2 style="margin:8px 0 4px;font-size:22px;color:#fef08a;">${victoryLine}</h2>
        <div style="font-size:12.5px;color:#a8b9d8;margin-bottom:8px;">战果：${th ? esc(th.bossName) : 'BOSS'} 已被拿下！</div>
        ${renderNpcForView(state, 'compact', 'victory')}
        <div class="coin-reward-banner">
          <div class="coin-reward-big">🪙 +${s.coinsEarned || 0} 闯关币</div>
          <div class="coin-reward-sub">${breakdownParts.join(' · ')}（现有 ${p.coins} 币）</div>
          ${canAfford
            ? `<button class="btn-gacha-cta" data-action="open-gacha">🎁 去抽盲盒！（可开 ${Math.floor(p.coins / packCost)} 包）</button>`
            : `<div class="coin-reward-hint">再攒 ${packCost - p.coins} 币就能抽一包盲盒啦！</div>`}
        </div>
        <div class="summary-grid">
          <div class="stat-box"><span class="stat-val">${s.accuracy}%</span><span class="stat-lbl">正确率</span></div>
          <div class="stat-box"><span class="stat-val">+${s.starsEarned}</span><span class="stat-lbl">获得星星</span></div>
          <div class="stat-box"><span class="stat-val">${s.maxStreak}</span><span class="stat-lbl">最高连对</span></div>
        </div>
        <div class="dimsum-tray" style="justify-content:center;margin-bottom:10px;">
          ${r.dimsum.map((d) => `<span class="dimsum-icon" title="${esc(d.name)}">${d.emoji}</span>`).join('') || '<span>下次一定拿满补给！</span>'}
        </div>
        ${r.newBadges.length ? `<div style="margin:10px 0;padding:10px;background:rgba(245,158,11,0.18);border:2px solid #f59e0b;border-radius:16px;font-size:14px;font-weight:800;color:#fef08a;">🎉 新徽章：${r.newBadges.map((id) => { const b = badgeById(id); return b ? `${b.icon} ${esc(b.name)}` : id; }).join('  ')}</div>` : ''}
        <div class="section-label" style="text-align:left;margin-top:12px;">📜 最近 5 局战绩</div>
        <div class="history-list">${historyHtml || '<div style="font-size:13px;color:var(--gz-sub);">暂无记录</div>'}</div>
        <div class="btn-row">
          <button class="btn-primary" data-action="replay" data-mode="${r.mode}" data-unit="${r.unitId || ''}">再来一局 🔁</button>
          <button class="btn-secondary" data-action="go-units">回单元列表</button>
          <button class="btn-secondary" data-action="go-home">回年级首页</button>
        </div>
      </section>
    `;
  }

  // ==================== 盲盒商店 & 卡册（保留完整 v3 体验） ====================
  function renderCollectibleCard(card, count, opts) {
    const o = opts || {};
    const rMeta = RARITY_META[card.rarity] || RARITY_META.R;
    const isOwned = count > 0;
    const holo = isOwned && (card.rarity === 'SR' || card.rarity === 'SSR' || card.rarity === 'UR');
    return `
      <div class="tgc-card rarity-${card.rarity} ${isOwned ? 'owned' : 'locked'} ${holo ? 'holo' : ''} ${o.compact ? 'compact' : ''}"
           ${isOwned ? `data-action="inspect-card" data-card="${card.id}"` : ''}>
        <div class="tgc-inner">
          <div class="tgc-top">
            <span class="rarity-pill r-${card.rarity}">${rMeta.label}</span>
            ${isOwned && count > 1 ? `<span class="tgc-count">×${count}</span>` : ''}
            ${o.isNew ? `<span class="new-badge">NEW</span>` : ''}
          </div>
          <div class="tgc-art">${isOwned ? CARDS_MOD.renderCardArt(card.id) : CARDS_MOD.renderLockedArt(card.rarity)}</div>
          <div class="tgc-name">${isOwned ? esc(card.name) : '???'}</div>
          ${o.refund > 0 ? `<div class="dup-chip">重复转化 +${o.refund} 币</div>` : ''}
        </div>
      </div>`;
  }

  function renderPackOpeningStage() {
    if (!packSession) return '';
    const ser = seriesById(packSession.seriesId) || DATA.CARD_SERIES[0];
    if (packSession.stage === 'sealed' || packSession.stage === 'ripping') {
      return `
        <div class="overlay-backdrop pack-backdrop">
          <div class="pack-stage">
            <div class="pack-stage-title">${ser.icon} ${esc(ser.name)}</div>
            <button class="foil-pack ${packSession.stage === 'ripping' ? 'ripping' : 'shaking'}" style="background:${ser.packColor};" data-action="rip-pack">
              <div class="foil-tear-line"></div>
              <div class="foil-sheen"></div>
              <div class="foil-icon">${ser.icon}</div>
              <div class="foil-name">${esc(ser.short)}</div>
              <div class="foil-sub">${packSession.result.drawCount === 5 ? '五连豪华包 · 保底 SR+' : '单抽盲盒包'}</div>
              <div class="foil-hint">${packSession.stage === 'ripping' ? '✨ 正在撕开…' : '👆 点我撕开盲盒！'}</div>
            </button>
            <div class="pack-actions"><button class="btn-secondary btn-sm" data-action="close-pack">先收起来</button></div>
          </div>
        </div>`;
    }
    const results = packSession.result.results;
    const allFlipped = packSession.flipped.every(Boolean);
    const flipCardsHtml = results.map((res, idx) => `
      <div class="flip-slot ${results.length === 1 ? 'single' : ''} ${packSession.flipped[idx] ? 'flipped' : ''}" data-action="flip-card" data-idx="${idx}">
        <div class="flip-inner">
          <div class="flip-back" style="background:${ser.packColor};">
            <span class="flip-back-icon">${ser.icon}</span>
            <span class="flip-back-txt">点我翻开</span>
            <span class="rarity-pill r-${res.rarity}" style="margin-top:6px;">${RARITY_META[res.rarity].label} 光芒</span>
          </div>
          <div class="flip-front">${renderCollectibleCard(res.card, res.countAfter, { isNew: res.isNew, refund: res.refund })}</div>
        </div>
      </div>`).join('');

    return `
      <div class="overlay-backdrop pack-backdrop">
        <div class="pack-reveal-box">
          <h2>🎉 ${esc(ser.name)} · 开箱惊喜</h2>
          <div class="reveal-grid ${results.length === 1 ? 'single' : 'five'}">${flipCardsHtml}</div>
          ${allFlipped && packSession.result.totalRefund > 0 ? `<div class="refund-summary">重复卡牌已自动转化为 <b>+${packSession.result.totalRefund} 闯关币</b>！</div>` : ''}
          <div class="btn-row">
            ${!allFlipped ? `<button class="btn-primary" data-action="flip-all">全部翻开 ✨</button>` : ''}
            <button class="btn-primary" data-action="close-pack-to-album">看看我的卡册</button>
            <button class="btn-secondary" data-action="close-pack">继续抽包</button>
          </div>
        </div>
      </div>`;
  }

  function renderGachaPage(state) {
    const p = state.progress;
    const eco = DATA.BALANCE.economy;
    const owned = ownedCardCount(p);
    const seriesHtml = DATA.CARD_SERIES.map((ser) => {
      const sCards = DATA.CARDS.filter((c) => c.series === ser.id);
      const sOwned = sCards.filter((c) => (p.cards[c.id] || 0) > 0).length;
      const can1 = p.coins >= eco.singlePackCost;
      const can5 = p.coins >= eco.fivePackCost;
      return `
        <div class="pack-card">
          <div class="pack-art" style="background:${ser.packColor};"><div class="pack-art-sheen"></div><span class="pack-art-icon">${ser.icon}</span><span class="pack-art-badge">${sOwned}/${sCards.length}</span></div>
          <div class="pack-info">
            <div class="pack-title">${esc(ser.name)}</div>
            <div class="pack-desc">${esc(ser.desc)}</div>
            <div class="pack-odds">R 60% · SR 28% · SSR 9% · UR 3%</div>
            <div class="pack-btns">
              <button class="btn-draw-one ${can1 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="1" ${can1 ? '' : 'disabled'}>单抽 🪙${eco.singlePackCost}</button>
              <button class="btn-draw-five ${can5 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="5" ${can5 ? '' : 'disabled'}>五连 🪙${eco.fivePackCost} <span>必出SR+</span></button>
            </div>
          </div>
        </div>`;
    }).join('');
    return `
      <div class="reward-nav"><button class="btn-secondary btn-sm" data-action="close-overlay">← 返回学习</button><div class="reward-tabs"><button class="rtab active" data-action="open-gacha">🎁 盲盒抽卡</button><button class="rtab" data-action="open-album">🃏 我的卡册 (${owned}/${DATA.CARDS.length})</button></div></div>
      ${renderNpcForView(state, 'compact', 'gacha')}
      <section class="wallet-bar"><div><div class="wallet-label">我的闯关币余额</div><div class="wallet-coins">🪙 ${p.coins}</div></div><div class="wallet-tips"><span>3★ +60币 · 12题 +15 · 16题 +35 · 首通 +40</span><span>重复返币：R+10 / SR+25 / SSR+60 / UR+120</span></div></section>
      <div class="pack-list">${seriesHtml}</div>`;
  }

  function renderAlbumPage(state) {
    const p = state.progress;
    const owned = ownedCardCount(p);
    const filtered = DATA.CARDS.filter((c) => albumFilter === 'all' || c.series === albumFilter);
    const tabs = [{ id: 'all', label: `全部 (${DATA.CARDS.length})` }, ...DATA.CARD_SERIES.map((s) => ({ id: s.id, label: `${s.icon} ${s.short}` }))]
      .map((t) => `<button class="subj-tab ${albumFilter === t.id ? 'active' : ''}" data-action="filter-album" data-filter="${t.id}">${esc(t.label)}</button>`).join('');
    return `
      <div class="reward-nav"><button class="btn-secondary btn-sm" data-action="close-overlay">← 返回学习</button><div class="reward-tabs"><button class="rtab" data-action="open-gacha">🎁 盲盒抽卡</button><button class="rtab active" data-action="open-album">🃏 我的卡册 (${owned}/${DATA.CARDS.length})</button></div></div>
      <div class="subj-tabs">${tabs}</div>
      <div class="album-grid">${filtered.map((c) => renderCollectibleCard(c, p.cards[c.id] || 0, { compact: true })).join('')}</div>`;
  }

  function renderInspectModal(state) {
    if (!inspectCardId) return '';
    const card = cardById(inspectCardId);
    if (!card) return '';
    const count = (state.progress.cards && state.progress.cards[card.id]) || 0;
    const ser = seriesById(card.series);
    const rMeta = RARITY_META[card.rarity];
    return `<div class="overlay-backdrop" data-action="close-inspect-bg"><div class="inspect-modal rarity-${card.rarity}" id="inspect-card-stage"><div class="inspect-glare" id="inspect-glare"></div><div class="inspect-top"><span class="rarity-pill r-${card.rarity}">${rMeta.label} · ${rMeta.name}</span><span class="inspect-series">${ser ? ser.icon + ' ' + esc(ser.short) : ''}</span></div><div class="inspect-art">${CARDS_MOD.renderCardArt(card.id)}</div><h2 class="inspect-name">${esc(card.name)}</h2><div class="inspect-title">${esc(card.title)}</div><p class="inspect-flavor">${esc(card.flavor)}</p><div class="inspect-foot"><span class="pill">已拥有 ×${count}</span><button class="btn-primary btn-sm" data-action="close-inspect">收好卡牌</button></div></div></div>`;
  }

  function renderAudioModal(state) {
    const p = state.progress;
    const a = p.audioSettings || {};
    const zhVoices = rankVoices(true);
    const enVoices = rankVoices(false);
    const zhOptions = [`<option value="" ${!a.zhVoiceURI ? 'selected' : ''}>✨ 智能优选中文</option>`, ...zhVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.zhVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)].join('');
    const enOptions = [`<option value="" ${!a.enVoiceURI ? 'selected' : ''}>✨ 智能优选英语</option>`, ...enVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.enVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)].join('');
    const speedBtns = [{ id: 'slow', label: '慢速' }, { id: 'normal', label: '正常' }, { id: 'brisk', label: '轻快' }]
      .map((sp) => `<button class="speed-btn ${a.speed === sp.id ? 'active' : ''}" data-action="set-speed" data-speed="${sp.id}">${sp.label}</button>`).join('');

    return `<div class="overlay-backdrop" data-action="close-audio-bg"><div class="modal-box audio-modal">
      <h2>🎧 配音与音效设置</h2>
      <div class="audio-field"><label>中文朗读音色（${zhVoices.length} 个）</label><div class="voice-row"><select id="sel-zh-voice" data-change="zh-voice">${zhOptions}</select><button class="icon-btn" data-action="test-zh-voice">▶ 试听</button></div></div>
      <div class="audio-field"><label>英语朗读音色（${enVoices.length} 个）</label><div class="voice-row"><select id="sel-en-voice" data-change="en-voice">${enOptions}</select><button class="icon-btn" data-action="test-en-voice">▶ 试听</button></div></div>
      <div class="audio-field"><label>朗读语速</label><div class="speed-group">${speedBtns}</div></div>
      <div class="toggle-list">
        <button class="toggle-row" data-action="toggle-sound"><span>🔔 科幻光束/护盾音效</span><span class="switch ${p.soundOn ? 'on' : ''}">${p.soundOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-speech"><span>🗣️ 自动朗读题目与单词</span><span class="switch ${p.speechOn ? 'on' : ''}">${p.speechOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-praise"><span>🎉 答对语音夸奖与鼓励</span><span class="switch ${a.praiseVoiceOn !== false ? 'on' : ''}">${a.praiseVoiceOn !== false ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-npc"><span>🤖 NPC 任务提示</span><span class="switch ${a.npcEnabled !== false ? 'on' : ''}">${a.npcEnabled !== false ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-bgm"><span>🎵 轻快背景节奏</span><span class="switch ${a.bgmOn ? 'on' : ''}">${a.bgmOn ? '开' : '关'}</span></button>
      </div>
      <div class="btn-row" style="justify-content:flex-end;margin-top:14px;"><button class="btn-primary btn-sm" data-action="close-audio">完成</button></div>
    </div></div>`;
  }

  function renderPausedModal() {
    return `<div class="overlay-backdrop"><div class="modal-box" style="text-align:center;"><h2>⏸ 能量补充中</h2><p style="font-size:14px;color:var(--gz-sub);margin:0 0 16px;">进度已自动保存，随时回来继续对决！</p><div class="btn-row"><button class="btn-primary" data-action="resume">继续战斗 ▶</button><button class="btn-secondary" data-action="go-home">回首页（保留进度）</button></div></div></div>`;
  }

  function renderParentModal(state) {
    const p = state.progress;
    const rate = (sub) => { const s = p.bySubject[sub]; return !s || !s.answered ? '暂无' : `${Math.round((s.correct / s.answered) * 100)}%（${s.correct}/${s.answered}）`; };
    const weakHtml = p.weakSpots.length ? p.weakSpots.map((w) => `<span class="weak-chip">${esc(w.topic)} ×${w.count}</span>`).join('') : '<span style="font-size:13px;color:#34d399;font-weight:700;">目前没有薄弱知识点，真棒！</span>';
    const doneUnits = Object.values(p.unitStats || {}).filter((u) => u.stars >= 1).length;
    return `<div class="overlay-backdrop" data-action="close-parent-bg"><div class="modal-box">
      <h2>👨‍👩‍👧 家长看板（v6 知识大乱斗）</h2>
      <div class="parent-stat-row"><span>今日答题</span><span>${p.today.correct} / ${p.today.answered} 题</span></div>
      <div class="parent-stat-row"><span>累计总星星</span><span>⭐ ${p.totalStars}（最高连对 ${p.bestStreak}）</span></div>
      <div class="parent-stat-row"><span>闯关币 / 卡册</span><span>🪙 ${p.coins} · 🃏 ${ownedCardCount(p)}/${DATA.CARDS.length}</span></div>
      <div class="parent-stat-row"><span>已点亮单元</span><span>${doneUnits} / ${DATA.UNITS.length} 单元（默认 ${p.practiceLength || 12}题/局）</span></div>
      <div class="parent-stat-row"><span>语文（新统编版）</span><span>${rate('cn')}</span></div>
      <div class="parent-stat-row"><span>数学（新人教版）</span><span>${rate('math')}</span></div>
      <div class="parent-stat-row"><span>英语（广州口语）</span><span>${rate('en')}</span></div>
      <div class="section-label" style="margin:12px 0 4px;">需要多鼓励的小知识点</div>
      <div style="margin-bottom:12px;">${weakHtml}</div>
      <div style="font-size:12px;color:var(--gz-sub);margin-bottom:12px;">注：英语下册 U1–U2 公开目录暂未核实到原文，未作编造。</div>
      <div class="btn-row" style="justify-content:space-between;"><button class="btn-secondary" style="color:#fda4af;border-color:#fb7185;" data-action="reset-all">清空全部进度</button><button class="btn-primary btn-sm" data-action="close-parent">关闭</button></div>
    </div></div>`;
  }

  function renderHomeRouter(state) {
    if (navStep === 'semester') return renderSemesterStep(state);
    if (navStep === 'subject') return renderSubjectStep(state);
    if (navStep === 'units') return renderUnitsStep(state);
    return renderGradeStep(state);
  }

  // ==================== 总渲染 & Canvas 手写板挂载 ====================
  function mountTracerIfPresent(state) {
    destroyActiveTracer();
    const canvas = document.getElementById('trace-canvas');
    if (!canvas || !PRACTICE_MOD) return;

    let mode = 'tianzige';
    let target = '日';
    if (drillModal && (drillModal.type === 'cn_trace' || drillModal.type === 'en_trace')) {
      const items = getDrillItems(drillModal.type);
      const item = items[((drillModal.idx % items.length) + items.length) % items.length];
      mode = drillModal.type === 'en_trace' ? 'fourline' : 'tianzige';
      target = drillModal.type === 'en_trace' ? item.target : item.char;
    } else if (state.run && state.run.currentQuestion && state.run.currentQuestion.trace) {
      mode = state.run.currentQuestion.trace.mode;
      target = state.run.currentQuestion.trace.target;
    }

    activeTracer = PRACTICE_MOD.createCanvasTracer(canvas, {
      mode,
      guide: target,
      showGuide: traceShowGuide,
      lineWidth: mode === 'fourline' ? 6.5 : 10,
      onChange(stats) {
        const wasReady = traceHasInk;
        traceHasInk = Boolean(stats.hasEnoughInk);
        const btn = appBody.querySelector('.btn-trace-done');
        if (btn) {
          btn.disabled = !traceHasInk;
          btn.classList.toggle('ready', traceHasInk);
          btn.textContent = traceHasInk ? '✨ 写好啦！发射能量！' : '✍️ 请先在格子里写一写';
        }
        // Live-update NPC bubble into traceReady reaction without wiping canvas ink!
        if (!wasReady && traceHasInk && !drillModal && isNpcEnabled()) {
          const stNow = engine.getState();
          const qNow = stNow.run && stNow.run.currentQuestion;
          if (qNow && (qNow.kind === 'cn_trace' || qNow.kind === 'en_trace')) {
            const line = NPC_MOD.pickLine('traceReady', '', npcShuffleSeed);
            npcCurrentLine = line;
            npcLastContextKey = `q:${qNow.id}:traceReady`;
            const npcEl = appBody.querySelector('.npc-bar');
            if (npcEl) {
              npcEl.outerHTML = NPC_MOD.renderNpcBarHtml({
                themeId: stNow.progress.battleTheme || 'titan',
                expr: line.expr,
                badge: line.badge,
                badgeCls: 'hot',
                text: line.text,
                collapsed: npcCollapsed,
                variant: 'compact',
                animate: true,
                uid: `traceReady_${qNow.id}`,
              });
            }
          }
        }
      },
    });
  }

  function render() {
    const state = engine.getState();
    const curQ = state.run ? state.run.currentQuestion : null;
    if (!overlayPage && !lessonView && !drillModal && curQ && curQ.id !== lastQuestionId) {
      lastQuestionId = curQ.id;
      make10Moved = 0;
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      mathAnimOpen = false;
      mathAnimStep = 0;
      clearTimers();
      traceHasInk = false;
      traceShowGuide = true;
      speakState = { status: 'idle', transcript: '' };
      cleanupSpeechRec();
      if (state.phase === 'playing') speak(curQ.speakText, curQ.speakLang);
    }
    if (!curQ) lastQuestionId = '';

    syncBattleVisibility(state);

    let body = '';
    if (overlayPage === 'gacha') body = renderGachaPage(state);
    else if (overlayPage === 'album') body = renderAlbumPage(state);
    else if (lessonView) body = renderLessonTheater(state);
    else if (state.phase === 'ready') body = renderHomeRouter(state);
    else if (state.phase === 'playing' || state.phase === 'paused') body = renderPlaying(state);
    else if (state.phase === 'settled') body = renderSettled(state);

    if (state.phase === 'paused' && !overlayPage && !lessonView) body += renderPausedModal();
    if (drillModal) body += renderDrillModal();
    if (packSession) body += renderPackOpeningStage();
    if (inspectCardId) body += renderInspectModal(state);
    if (audioModalOpen) body += renderAudioModal(state);
    if (parentModalOpen) body += renderParentModal(state);
    if (toastText) body += `<div class="toast-msg" role="status">${esc(toastText)}</div>`;

    topbarDock.innerHTML = renderTopBar(state);
    appBody.innerHTML = body;
    mountTracerIfPresent(state);
  }

  function fireAnswerFeedback(fb) {
    const a = engine.getState().progress.audioSettings || {};
    const st = engine.getState();
    const fx = ensureBattleFX();
    const th = themeById(st.progress.battleTheme || 'titan');
    if (fb.correct) {
      sfxCorrect(fb.streak);
      launchConfetti(fb.streak >= 5 ? 56 : fb.comboBonus ? 40 : 22);
      const dmText = (fb.streak >= 3 && th && th.hype) ? th.hype[fb.streak % th.hype.length] : fb.praise;
      spawnDanmaku(dmText, fb.streak >= 5 ? 'ultimate' : fb.comboBonus ? 'combo' : 'hit');
      if (fx && st.run) {
        const hpLeft = Math.max(0, 100 - Math.round((st.run.correct / Math.max(1, st.run.total)) * 100));
        if (fb.streak >= 5) fx.trigger('ultimate', { bossHp: hpLeft });
        else if (fb.streak >= 3) fx.trigger('clash', { bossHp: hpLeft });
        else fx.trigger('attack', { bossHp: hpLeft });
      }
      if (a.praiseVoiceOn !== false) {
        const isEn = /^[A-Za-z!\s']+$/.test(fb.praise);
        speak(fb.praise, isEn ? 'en-US' : 'zh-CN');
      }
    } else {
      sfxWrong();
      spawnDanmaku(fb.praise, 'shield');
      if (fx) fx.trigger('shield');
      if (a.praiseVoiceOn !== false) {
        const isEn = /^[A-Za-z!\s'.]+$/.test(fb.praise);
        speak(fb.praise, isEn ? 'en-US' : 'zh-CN');
      }
    }
    // Auto-play math explanation gently on feedback!
    const q = st.run && st.run.currentQuestion;
    if (q && q.mathAnim) {
      startMathAnimAutoPlay();
    }
  }

  // ==================== 英语口语跟读处理（支持降级） ====================
  function triggerSpeakRecord(targetText) {
    cleanupSpeechRec();
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (Rec) {
      try {
        const rec = new Rec();
        activeRecognition = rec;
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 2;
        speakState = { status: 'listening', transcript: '' };
        render();

        let settled = false;
        rec.onresult = (ev) => {
          settled = true;
          const said = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
          const scored = PRACTICE_MOD.scoreSpokenEn(targetText, said);
          if (scored.pass) {
            speakState = { status: 'success', transcript: said };
            completeSpeakPass();
          } else {
            speakState = { status: 'retry', transcript: said };
            sfxShieldBlock();
            render();
          }
        };
        rec.onerror = () => {
          if (settled) return;
          settled = true;
          startSpeakFallback();
        };
        rec.onend = () => {
          activeRecognition = null;
          if (!settled) startSpeakFallback();
        };
        rec.start();
        speakFallbackTimer = window.setTimeout(() => {
          if (!settled) {
            try { rec.stop(); } catch (_e) {}
            startSpeakFallback();
          }
        }, 4200);
        return;
      } catch (_e) {}
    }
    startSpeakFallback();
  }

  function startSpeakFallback() {
    cleanupSpeechRec();
    speakState = { status: 'fallback', transcript: '' };
    sfxTap();
    render();
  }

  function completeSpeakPass() {
    cleanupSpeechRec();
    if (drillModal) {
      sfxCorrect(2);
      launchConfetti(22);
      render();
      return;
    }
    const res = engine.submitAnswer('__PASS__');
    if (res.ok) {
      fireAnswerFeedback(res.feedback);
      persist();
      render();
    }
  }

  // ==================== 事件代理 ====================
  appEl.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-change]');
    if (!sel) return;
    if (sel.dataset.change === 'zh-voice') { engine.updateAudioSettings({ zhVoiceURI: sel.value }); persist(); speak('欢迎来到羊城超能特训营！准备开黑直接封神！', 'zh-CN', true); }
    else if (sel.dataset.change === 'en-voice') { engine.updateAudioSettings({ enVoiceURI: sel.value }); persist(); speak('Awesome! Super star!', 'en-US', true); }
  });

  appEl.addEventListener('mousemove', (e) => {
    const card = document.getElementById('inspect-card-stage');
    const glare = document.getElementById('inspect-glare');
    if (!card || !glare) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    card.style.transform = `perspective(700px) rotateX(${((0.5 - y) * 14).toFixed(1)}deg) rotateY(${((x - 0.5) * 14).toFixed(1)}deg)`;
    glare.style.background = `radial-gradient(circle at ${(x * 100).toFixed(0)}% ${(y * 100).toFixed(0)}%, rgba(255,255,255,0.45), transparent 60%)`;
  });

  appEl.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const action = t.dataset.action;

    if (action === 'close-parent-bg') { if (e.target === t) { parentModalOpen = false; render(); } return; }
    if (action === 'close-audio-bg') { if (e.target === t) { audioModalOpen = false; render(); } return; }
    if (action === 'close-inspect-bg') { if (e.target === t) { inspectCardId = null; render(); } return; }
    if (action === 'close-drill-bg') { if (e.target === t) { clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); drillModal = null; render(); } return; }

    // 四级课程导航
    if (action === 'nav-brand') {
      sfxTap(); clearToast(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
      overlayPage = null; lessonView = null; drillModal = null;
      const st = engine.getState();
      if (st.phase === 'paused' && st.run) { pendingResumeSnapshot = engine.serialize(); writeSave(pendingResumeSnapshot); }
      engine.goHome(); navStep = 'grade';
      if (!pendingResumeSnapshot) persist();
      render(); return;
    }
    if (action === 'nav-to') { sfxTap(); clearToast(); lessonView = null; navStep = t.dataset.step; render(); return; }
    if (action === 'pick-grade') { sfxTap(); clearToast(); engine.setGrade(Number(t.dataset.grade)); navStep = 'semester'; persist(); render(); return; }
    if (action === 'locked-grade') { sfxTap(); showToast(`「${t.dataset.label}」新教材正在火热制作中，先来一年级闯关攒盲盒吧！`); return; }
    if (action === 'jump-last') { sfxTap(); clearToast(); navStep = 'units'; render(); return; }
    if (action === 'pick-sem') { sfxTap(); clearToast(); engine.setSemester(t.dataset.sem); navStep = 'subject'; persist(); render(); return; }
    if (action === 'pick-subj') { sfxTap(); clearToast(); engine.setSubject(t.dataset.subj); navStep = 'units'; persist(); render(); return; }
    if (action === 'switch-sem') { sfxTap(); clearToast(); engine.setSemester(t.dataset.sem); persist(); render(); return; }
    if (action === 'switch-subj') { sfxTap(); clearToast(); engine.setSubject(t.dataset.subj); persist(); render(); return; }
    if (action === 'set-length') { sfxTap(); engine.setPracticeLength(Number(t.dataset.len)); persist(); render(); return; }
    if (action === 'set-theme') {
      const nextTheme = t.dataset.theme;
      if (!nextTheme) return;
      engine.setBattleTheme(nextTheme);
      const th = themeById(nextTheme);
      sfxLaserCharge();
      const fx = ensureBattleFX();
      if (fx && th) {
        fx.setTheme(nextTheme, { heroName: th.heroName, bossName: th.bossName });
        fx.trigger('attack', { callout: th.short + ' 已切换!' });
      }
      if (th && th.hype && th.hype[0]) spawnDanmaku(th.hype[0], 'combo');
      persist();
      render();
      return;
    }

    // v6 NPC 任务提示交互
    if (action === 'npc-shuffle') {
      if (!NPC_MOD) return;
      sfxTap();
      npcShuffleSeed += 1;
      npcAnimateNext = true;
      if (drillModal && drillModal.briefingOpen) {
        npcCurrentLine = NPC_MOD.pickLine('briefing', drillModal.type, npcShuffleSeed);
        render();
        return;
      }
      const stNow = engine.getState();
      const payload = resolveNpcPayload(stNow);
      npcLastContextKey = payload.contextKey;
      npcCurrentLine = NPC_MOD.pickLine(payload.category, payload.subKey, npcShuffleSeed);
      // Avoid destroying an active drawing canvas mid-stroke by updating NPC bar inline if tracer exists!
      if (activeTracer && !drillModal) {
        const npcEl = appBody.querySelector('.npc-bar');
        if (npcEl) {
          npcEl.outerHTML = NPC_MOD.renderNpcBarHtml({
            themeId: stNow.progress.battleTheme || 'titan',
            expr: npcCurrentLine.expr,
            badge: npcCurrentLine.badge,
            text: npcCurrentLine.text,
            collapsed: npcCollapsed,
            variant: 'compact',
            animate: true,
            uid: `shuf_${npcShuffleSeed}`,
          });
          npcAnimateNext = false;
          return;
        }
      }
      render();
      return;
    }
    if (action === 'npc-speak') {
      const pNow = engine.getState().progress;
      const aNow = pNow.audioSettings || {};
      if (!pNow.speechOn || aNow.speechOn === false) {
        showToast('已关闭语音朗读，可在「配音设置」中开启哦～');
        return;
      }
      if (drillModal && drillModal.briefingOpen && NPC_MOD) {
        const brief = NPC_MOD.getMiniGameBriefing(drillModal.type);
        if (brief && brief.speakText) speak(stripNpcDecor(brief.speakText), 'zh-CN', true);
        return;
      }
      if (npcCurrentLine && npcCurrentLine.text) {
        speak(stripNpcDecor(npcCurrentLine.text), 'zh-CN', true);
      }
      return;
    }
    if (action === 'npc-collapse') {
      sfxTap();
      npcCollapsed = !npcCollapsed;
      if (activeTracer && !drillModal) {
        const stNow = engine.getState();
        const npcEl = appBody.querySelector('.npc-bar');
        if (npcEl && npcCurrentLine) {
          npcEl.outerHTML = NPC_MOD.renderNpcBarHtml({
            themeId: stNow.progress.battleTheme || 'titan',
            expr: npcCurrentLine.expr,
            badge: npcCurrentLine.badge,
            text: npcCurrentLine.text,
            collapsed: npcCollapsed,
            variant: 'compact',
            animate: false,
            uid: `col_${npcCollapsed ? '1' : '0'}`,
          });
          return;
        }
      }
      render();
      return;
    }

    // 专项操练弹窗（v6：先弹「① 原理 → ② 方法 → ③ 开玩！」NPC 课前简报卡）
    if (action === 'open-drill') {
      sfxTap(); clearTimers(); cleanupSpeechRec();
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      mathAnimStep = 0; traceHasInk = false; traceShowGuide = true;
      speakState = { status: 'idle', transcript: '' };
      npcAnimateNext = true;
      drillModal = { type: t.dataset.drill, idx: 0, briefingOpen: true };
      render(); return;
    }
    if (action === 'drill-start' || action === 'drill-skip') {
      if (!drillModal) return;
      sfxSpeedWhoosh();
      drillModal.briefingOpen = false;
      render(); return;
    }
    if (action === 'drill-briefing') {
      if (!drillModal) return;
      sfxTap(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
      npcAnimateNext = true;
      drillModal.briefingOpen = true;
      render(); return;
    }
    if (action === 'close-drill') { sfxTap(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); drillModal = null; render(); return; }
    if (action === 'drill-prev' || action === 'drill-next') {
      sfxTap(); clearTimers(); cleanupSpeechRec();
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      mathAnimStep = 0; traceHasInk = false; speakState = { status: 'idle', transcript: '' };
      drillModal.idx += action === 'drill-next' ? 1 : -1;
      render(); return;
    }
    if (action === 'drill-jump') {
      sfxTap(); clearTimers();
      mathAnimStep = 0;
      drillModal.idx = Number(t.dataset.idx) || 0;
      startMathAnimAutoPlay();
      return;
    }

    // 三阶教学剧场：① 学原理 → ② 学方法 → ③ 闯关练
    if (action === 'open-unit-lesson') {
      sfxLaserCharge(); pendingResumeSnapshot = null; overlayPage = null; drillModal = null;
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      lessonAnimStep = 0;
      lessonView = { unitId: t.dataset.unit, step: 'principle', methodIdx: 0 };
      const lesson = engine.getLessonFor(t.dataset.unit);
      if (lesson) speak(lesson.principle.speak, 'zh-CN');
      render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { titanHp: 100, callout: '能量充能中!' });
      return;
    }
    if (action === 'lesson-close') { sfxTap(); clearTimers(); lessonView = null; render(); return; }
    if (action === 'lesson-speak') {
      const lesson = lessonView && engine.getLessonFor(lessonView.unitId);
      if (lesson) speak(lessonView.step === 'principle' ? lesson.principle.speak : lesson.method.speak, 'zh-CN', true);
      return;
    }
    if (action === 'lesson-to-method') {
      sfxTap(); clearTimers();
      lessonView.step = 'method'; lessonView.methodIdx = 0;
      const lesson = engine.getLessonFor(lessonView.unitId);
      if (lesson) speak(lesson.method.speak, 'zh-CN');
      render(); return;
    }
    if (action === 'lesson-back-principle') { sfxTap(); clearTimers(); lessonView.step = 'principle'; render(); return; }
    if (action === 'lesson-method-step') {
      sfxTap();
      lessonView.methodIdx = Number(t.dataset.idx) || 0;
      render(); return;
    }
    if (action === 'lesson-skip' || action === 'lesson-start-practice') {
      sfxSpeedWhoosh(); clearTimers();
      const uid = lessonView.unitId;
      lessonView = null;
      const st = engine.getState();
      engine.startRun({ unitId: uid, length: st.progress.practiceLength || 12 });
      persist(); render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { titanHp: 100, callout: '全军出击!' });
      return;
    }

    // 直接学科随机开局
    if (action === 'start-mode') {
      sfxSpeedWhoosh(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, semester: st.progress.semester, length: st.progress.practiceLength || 12 });
      persist(); render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { titanHp: 100, callout: '全军出击!' });
      return;
    }
    if (action === 'replay') {
      sfxSpeedWhoosh(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, unitId: t.dataset.unit || null, semester: st.progress.semester, length: st.progress.practiceLength || 12 });
      persist(); render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { titanHp: 100, callout: '再次出击!' });
      return;
    }
    if (action === 'resume-saved' && pendingResumeSnapshot) {
      engine.restore(pendingResumeSnapshot); engine.resume(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      sfxTap(); persist(); render(); return;
    }
    if (action === 'discard-saved') { pendingResumeSnapshot = null; sfxTap(); persist(); render(); return; }

    // 拼读互动
    if (action === 'blend-tap') {
      sfxTap();
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      let blend = q && q.blend;
      if (drillModal && drillModal.type === 'cn_blend') {
        const list = getDrillItems('cn_blend');
        blend = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (lessonView) {
        blend = { initial: 'b', toneFinal: 'ā', syllable: 'bā', word: '八个' };
      }
      if (t.dataset.part === 'initial') { blendState.tappedInit = true; if (blend) speak(blend.initial, 'zh-CN', true); }
      else if (t.dataset.part === 'medial') { if (blend && blend.medial) speak(blend.medial, 'zh-CN', true); }
      else { blendState.tappedFinal = true; if (blend) speak(blend.toneFinal, 'zh-CN', true); }
      render(); return;
    }
    if (action === 'blend-collide') {
      sfxSpeedWhoosh();
      blendState.collided = true;
      let blend = null;
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (drillModal && drillModal.type === 'cn_blend') {
        const list = getDrillItems('cn_blend');
        blend = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (lessonView) {
        blend = { syllable: 'bā', char: '八', word: '八个' };
      } else if (q && q.blend) {
        blend = q.blend;
      }
      if (blend) speak(`${blend.syllable}，${blend.word || blend.char || ''}`, 'zh-CN', true);
      launchConfetti(16, ['#38bdf8', '#fde047', '#ffffff']);
      render(); return;
    }

    // 书写画板控制
    if (action === 'trace-undo') { sfxTap(); if (activeTracer) activeTracer.undo(); return; }
    if (action === 'trace-clear') { sfxTap(); if (activeTracer) activeTracer.clear(); return; }
    if (action === 'trace-toggle-guide') {
      sfxTap();
      if (activeTracer) { traceShowGuide = activeTracer.toggleGuide(); t.textContent = traceShowGuide ? '👁 隐藏范字' : '👁 显示范字'; }
      return;
    }
    if (action === 'trace-done') {
      if (!traceHasInk) return;
      const res = engine.submitAnswer('__PASS__');
      if (res.ok) { fireAnswerFeedback(res.feedback); persist(); render(); }
      return;
    }

    // 英语口语跟读控制
    if (action === 'speak-model') {
      let item = null;
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (drillModal && drillModal.type === 'en_speak') {
        const list = getDrillItems('en_speak');
        item = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (q && q.speakItem) item = q.speakItem;
      if (item) speak(item.target, 'en-US', true, t.dataset.slow === '1');
      return;
    }
    if (action === 'speak-record') {
      let item = null;
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (drillModal && drillModal.type === 'en_speak') {
        const list = getDrillItems('en_speak');
        item = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (q && q.speakItem) item = q.speakItem;
      if (item) triggerSpeakRecord(item.target);
      return;
    }
    if (action === 'speak-self-pass') {
      speakState = { status: 'success', transcript: '' };
      completeSpeakPass();
      return;
    }

    // 数学动画控制
    if (action === 'toggle-math-anim') {
      sfxLaserCharge();
      mathAnimOpen = !mathAnimOpen;
      if (mathAnimOpen) startMathAnimAutoPlay();
      else { clearTimers(); render(); }
      return;
    }
    if (action === 'anim-step') {
      sfxTap(); clearTimers();
      const s = Number(t.dataset.step) || 0;
      if (lessonView) lessonAnimStep = s;
      else mathAnimStep = s;
      render(); return;
    }
    if (action === 'anim-next-step') {
      sfxTap(); clearTimers();
      if (lessonView) lessonAnimStep = (lessonAnimStep + 1) % 3;
      else mathAnimStep = (mathAnimStep + 1) % 3;
      render(); return;
    }
    if (action === 'anim-play') {
      sfxLaserCharge();
      if (lessonView) {
        lessonAnimStep = (lessonAnimStep + 1) % 3;
        render();
      } else {
        startMathAnimAutoPlay();
      }
      return;
    }

    // 凑十蒸笼点击
    if (action === 'move-one') {
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (q && q.visual && q.visual.type === 'make10' && make10Moved < q.visual.need) {
        make10Moved += 1; sfxTap();
        if (make10Moved === q.visual.need) { playTone(659.25, 0.16, 'triangle', 0, 0.12); playTone(880, 0.22, 'sine', 0.1, 0.12); }
        render();
      }
      return;
    }
    if (action === 'answer') {
      if (t.dataset.optSpeak) speak(t.dataset.optSpeak, 'zh-CN', true);
      const res = engine.submitAnswer(t.dataset.value);
      if (res.ok) { fireAnswerFeedback(res.feedback); persist(); render(); }
      return;
    }
    if (action === 'next') {
      sfxTap(); clearTimers(); cleanupSpeechRec();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') {
        sfxFanfare(); launchConfetti(60);
        const fx = ensureBattleFX();
        if (fx) fx.trigger('victory', { bossHp: 0 });
        spawnDanmaku('全场MVP！快领空投盲盒！', 'ultimate');
      }
      persist(); render(); return;
    }
    if (action === 'speak') {
      if (drillModal) {
        const list = getDrillItems(drillModal.type);
        const it = list[((drillModal.idx % list.length) + list.length) % list.length];
        if (drillModal.type === 'cn_trace') speak(`${it.char}，${it.pinyin}，共 ${it.strokes} 画`, 'zh-CN', true);
        else if (drillModal.type === 'en_trace') speak(it.target, 'en-US', true);
        return;
      }
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (q) speak(q.speakText, q.speakLang, true);
      return;
    }
    if (action === 'pause') { engine.pause(); persist(); render(); return; }
    if (action === 'resume') { engine.resume(); persist(); render(); return; }
    if (action === 'go-home') {
      clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
      const st = engine.getState();
      if (st.phase === 'paused' && st.run) { pendingResumeSnapshot = engine.serialize(); writeSave(pendingResumeSnapshot); }
      engine.goHome(); overlayPage = null; lessonView = null; navStep = 'grade';
      if (!pendingResumeSnapshot) persist();
      render(); return;
    }
    if (action === 'go-units') { sfxTap(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); engine.goHome(); overlayPage = null; lessonView = null; navStep = 'units'; persist(); render(); return; }

    // 盲盒卡册
    if (action === 'open-gacha') { sfxTap(); clearToast(); overlayPage = 'gacha'; render(); return; }
    if (action === 'open-album') { sfxTap(); clearToast(); overlayPage = 'album'; render(); return; }
    if (action === 'close-overlay') { sfxTap(); clearToast(); overlayPage = null; render(); return; }
    if (action === 'filter-album') { sfxTap(); albumFilter = t.dataset.filter; render(); return; }
    if (action === 'inspect-card') { sfxCardFlip(); inspectCardId = t.dataset.card; render(); return; }
    if (action === 'close-inspect') { sfxTap(); inspectCardId = null; render(); return; }
    if (action === 'draw-pack') {
      const count = Number(t.dataset.count) === 5 ? 5 : 1;
      const res = engine.drawPack(t.dataset.series, count);
      if (!res.ok) { showToast(`闯关币还差 ${res.needed || 0} 枚，再闯一关就能抽啦！`); return; }
      sfxPackRiser();
      packSession = { seriesId: t.dataset.series, stage: 'sealed', result: res, flipped: res.results.map(() => false) };
      persist(); render(); return;
    }
    if (action === 'rip-pack' && packSession && packSession.stage === 'sealed') {
      packSession.stage = 'ripping'; sfxFoilRip(); render();
      window.setTimeout(() => { if (!packSession) return; packSession.stage = 'reveal'; render(); }, 420);
      return;
    }
    if (action === 'flip-card' && packSession && packSession.stage === 'reveal') {
      const idx = Number(t.dataset.idx);
      if (packSession.flipped[idx]) { inspectCardId = packSession.result.results[idx].card.id; render(); return; }
      packSession.flipped[idx] = true;
      const r = packSession.result.results[idx];
      sfxCardFlip(); sfxReveal(r.rarity);
      if (r.refund > 0) window.setTimeout(sfxDuplicate, 220);
      if (r.rarity === 'UR') launchConfetti(70, ['#ff6b9d', '#ffd166', '#06d6a0', '#4cc9f0', '#c084fc']);
      else if (r.rarity === 'SSR') launchConfetti(48, ['#fde047', '#f59e0b', '#fff', '#fb923c']);
      else if (r.rarity === 'SR') launchConfetti(28, ['#a855f7', '#d8b4fe', '#fff', '#60a5fa']);
      render(); return;
    }
    if (action === 'flip-all' && packSession && packSession.stage === 'reveal') {
      let bestRank = 0; const rank = { R: 1, SR: 2, SSR: 3, UR: 4 };
      packSession.result.results.forEach((r, i) => { packSession.flipped[i] = true; if (rank[r.rarity] > bestRank) bestRank = rank[r.rarity]; });
      const bestR = Object.keys(rank).find((k) => rank[k] === bestRank) || 'R';
      sfxCardFlip(); sfxReveal(bestR);
      if (packSession.result.totalRefund > 0) window.setTimeout(sfxDuplicate, 260);
      if (bestR === 'UR') launchConfetti(72, ['#ff6b9d', '#ffd166', '#06d6a0', '#4cc9f0', '#c084fc']);
      else if (bestR === 'SSR') launchConfetti(50, ['#fde047', '#f59e0b', '#fff']);
      else if (bestR === 'SR') launchConfetti(30, ['#a855f7', '#d8b4fe', '#fff']);
      render(); return;
    }
    if (action === 'close-pack') { sfxTap(); packSession = null; render(); return; }
    if (action === 'close-pack-to-album') { sfxTap(); packSession = null; overlayPage = 'album'; render(); return; }

    // 音频 & 家长面板
    if (action === 'open-audio') { sfxTap(); refreshVoices(); parentModalOpen = false; audioModalOpen = true; render(); return; }
    if (action === 'close-audio') { sfxTap(); audioModalOpen = false; render(); return; }
    if (action === 'test-zh-voice') { speak('大脑CPU直接拉满！这波操作666，准备拿下对面！', 'zh-CN', true); return; }
    if (action === 'test-en-voice') { speak('Hello! Super star! Awesome strike!', 'en-US', true); return; }
    if (action === 'set-speed') { sfxTap(); engine.updateAudioSettings({ speed: t.dataset.speed }); persist(); render(); return; }
    if (action === 'toggle-sound') { engine.toggleSound(); syncBgm(); persist(); render(); return; }
    if (action === 'toggle-speech') { engine.toggleSpeech(); persist(); render(); return; }
    if (action === 'toggle-praise') { engine.updateAudioSettings({ praiseVoiceOn: !(engine.getState().progress.audioSettings.praiseVoiceOn !== false) }); persist(); render(); return; }
    if (action === 'toggle-npc') { engine.updateAudioSettings({ npcEnabled: !(engine.getState().progress.audioSettings.npcEnabled !== false) }); persist(); render(); return; }
    if (action === 'toggle-bgm') { engine.updateAudioSettings({ bgmOn: !engine.getState().progress.audioSettings.bgmOn }); syncBgm(); persist(); render(); return; }
    if (action === 'open-parent') { parentModalOpen = true; render(); return; }
    if (action === 'close-parent') { parentModalOpen = false; render(); return; }
    if (action === 'reset-all') {
      if (window.confirm('确定要清空所有星星、闯关币、卡册和单元记录吗？')) {
        pendingResumeSnapshot = null; packSession = null; inspectCardId = null; overlayPage = null; lessonView = null; drillModal = null; navStep = 'grade';
        clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
        engine.resetProgress(); syncBgm(); parentModalOpen = false; persist(); render();
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    const state = engine.getState();
    if (drillModal) { if (e.key === 'Escape') { clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); drillModal = null; render(); } return; }
    if (inspectCardId) { if (e.key === 'Escape') { inspectCardId = null; render(); } return; }
    if (audioModalOpen) { if (e.key === 'Escape') { audioModalOpen = false; render(); } return; }
    if (parentModalOpen) { if (e.key === 'Escape') { parentModalOpen = false; render(); } return; }
    if (state.phase === 'paused' && !overlayPage && !lessonView) { if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.resume(); persist(); render(); } return; }
    if (overlayPage || lessonView || state.phase !== 'playing' || !state.run) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.pause(); persist(); render(); return; }
    if (e.key.toLowerCase() === 'r' && state.run.currentQuestion) { speak(state.run.currentQuestion.speakText, state.run.currentQuestion.speakLang, true); return; }
    if (state.run.awaitingNext && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); clearTimers(); cleanupSpeechRec();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') { sfxFanfare(); launchConfetti(60); const fx = ensureBattleFX(); if (fx) fx.trigger('victory', { bossHp: 0 }); spawnDanmaku('全场MVP！快领空投盲盒！', 'ultimate'); }
      persist(); render(); return;
    }
    const idx = ['1', '2', '3', '4'].indexOf(e.key);
    const q = state.run.currentQuestion;
    if (idx >= 0 && !state.run.awaitingNext && q && !q.interactive) {
      const opt = q.options[idx];
      if (opt) { const res = engine.submitAnswer(opt.value); if (res.ok) { fireAnswerFeedback(res.feedback); persist(); render(); } }
    }
  });

  window.__GA__ = {
    id: 'yangcheng-grade1-game',
    version: '6.0.0',
    title: '羊城超能特训营 · 知识大乱斗 v6',
    getState: () => engine.getState(),
    getNav: () => ({ navStep, overlayPage, lessonView, drillModal, audioModalOpen, parentModalOpen }),
    getNpcState: () => ({ collapsed: npcCollapsed, shuffleSeed: npcShuffleSeed, currentLine: npcCurrentLine, enabled: isNpcEnabled() }),
    toggleNpc: (on) => { engine.updateAudioSettings({ npcEnabled: Boolean(on) }); persist(); render(); return isNpcEnabled(); },
    setNav: (step) => { overlayPage = null; lessonView = null; drillModal = null; navStep = step; render(); },
    setBattleTheme: (themeId) => { engine.setBattleTheme(themeId); const th = themeById(themeId); const fx = ensureBattleFX(); if (fx && th) fx.setTheme(themeId, { heroName: th.heroName, bossName: th.bossName }); persist(); render(); return themeId; },
    setSeed: (s) => engine.reseed(s),
    openLesson: (unitId) => { overlayPage = null; drillModal = null; lessonView = { unitId, step: 'principle', methodIdx: 0 }; render(); },
    openDrill: (type, skipBriefing) => { overlayPage = null; lessonView = null; npcAnimateNext = true; drillModal = { type, idx: 0, briefingOpen: !skipBriefing }; render(); },
    triggerBattle: (mode, payload) => { const fx = ensureBattleFX(); if (fx) fx.trigger(mode, payload); return fx ? fx.getState() : null; },
    startRun: (arg1, arg2) => { pendingResumeSnapshot = null; overlayPage = null; lessonView = null; drillModal = null; const st = engine.startRun(arg1, arg2); persist(); render(); return st; },
    submitAnswer: (v) => { const r = engine.submitAnswer(v); if (r.ok) fireAnswerFeedback(r.feedback); persist(); render(); return r; },
    nextQuestion: () => { const st = engine.nextQuestion(); persist(); render(); return st; },
    drawPack: (seriesId, count) => { const r = engine.drawPack(seriesId, count); persist(); render(); return r; },
    openGacha: () => { overlayPage = 'gacha'; render(); },
    openAlbum: () => { overlayPage = 'album'; render(); },
    openAudio: () => { audioModalOpen = true; render(); },
    pause: () => { const st = engine.pause(); persist(); render(); return st; },
    resume: () => { const st = engine.resume(); persist(); render(); return st; },
    goHome: () => { overlayPage = null; lessonView = null; drillModal = null; navStep = 'grade'; const st = engine.goHome(); persist(); render(); return st; },
    resetProgress: () => { pendingResumeSnapshot = null; overlayPage = null; lessonView = null; drillModal = null; navStep = 'grade'; const st = engine.resetProgress(); persist(); render(); return st; },
  };

  render();
})();
