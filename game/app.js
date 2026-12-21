/**
 * 《羊城小状元：早茶闯关记》v3 视图与交互层
 * - 四级课程导航：年级 → 上/下学期 → 独立科目 → 专属单元（严格分科不混排）
 * - 潮流童趣语音与音效系统：智能中文/英语语音优选 + 配音音效设置抽屉 + 可选轻快背景乐
 * - 原创盲盒卡册系统：3 大系列 × 8 张 = 24 张全内联 SVG 卡牌 + 撕包/翻卡/全息闪耀动画
 * - 无缝兼容 v1 / v2 存档迁移
 */
(function () {
  'use strict';

  const DATA = window.GZ_GRADE1_DATA;
  const CARDS_MOD = window.GZ_GRADE1_CARDS;
  const ENGINE_MOD = window.GZ_GRADE1_ENGINE;
  const STORAGE_KEY = 'yangcheng_grade1_save_v3';

  const MODE_META = {
    mix: { name: '全科早茶闯关', icon: '🐐', sub: '语数英轮流上桌，综合冲刺' },
    cn: { name: '早茶识字亭', icon: '🥟', sub: '新统编版语文（拼音·识字·古诗·课文）' },
    math: { name: '点心凑十列车', icon: '🚂', sub: '新人教版数学（方位·凑十·图形·购物街）' },
    en: { name: '珠江英语气球屋', icon: '🎈', sub: '广州《英语口语》（U1–U6 听音·方位·点单）' },
  };

  const RARITY_META = {
    R: { label: 'R', name: '精良', color: '#2563eb' },
    SR: { label: 'SR', name: '稀有', color: '#7c3aed' },
    SSR: { label: 'SSR', name: '超稀有', color: '#d97706' },
    UR: { label: 'UR', name: '传说极光', color: '#db2777' },
  };

  function loadSave() {
    try {
      const raw =
        window.localStorage.getItem(STORAGE_KEY) ||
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
    } catch (_e) {
      // ignore
    }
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
  let parentModalOpen = false;
  let audioModalOpen = false;
  let albumFilter = 'all'; // all | egg | hero | tactical
  let inspectCardId = null;
  let packSession = null; // { seriesId, stage: 'sealed'|'ripping'|'reveal', result, flipped: boolean[] }
  let make10Moved = 0;
  let lastQuestionId = '';
  let toastText = '';
  let toastTimer = null;

  // 浏览器可用语音缓存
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

  // ==================== 智能语音优选系统 ====================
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
      ZH_PREFERRED.forEach((re, i) => {
        if (re.test(name)) score += (ZH_PREFERRED.length - i) * 6;
      });
    } else {
      if (lang === 'en-us' || lang === 'en_us') score += 40;
      else if (lang.startsWith('en-gb') || lang.startsWith('en-au')) score += 26;
      else if (lang.startsWith('en')) score += 15;
      else return -1;
      EN_PREFERRED.forEach((re, i) => {
        if (re.test(name)) score += (EN_PREFERRED.length - i) * 6;
      });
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
    const ranked = rankVoices(isZh);
    return ranked[0] || null;
  }

  function getSpeedRate(speed, isZh) {
    if (speed === 'slow') return isZh ? 0.8 : 0.74;
    if (speed === 'brisk') return isZh ? 1.14 : 1.04;
    return isZh ? 0.98 : 0.9;
  }

  function speak(text, lang, force) {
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
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang || (isZh ? 'zh-CN' : 'en-US');
      } else {
        u.lang = isZh ? 'zh-CN' : 'en-US';
      }
      u.rate = getSpeedRate(a.speed || 'normal', isZh);
      u.pitch = isZh ? 1.08 : 1.05;
      window.speechSynthesis.speak(u);
    } catch (_e) {}
  }

  // ==================== 升级版 Web Audio 合成音效 + 可选轻快 BGM ====================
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

  function playNoiseBurst(duration, freqCenter, delay, peak) {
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
    filter.Q.setValueAtTime(2.2, ctx.currentTime + (delay || 0));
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

  // Bouncy pop
  const sfxTap = () => playTone(520, 0.065, 'sine', 0, 0.075, 760);

  // Escalating pentatonic chimes based on streak
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function sfxCorrect(streak) {
    const idx = Math.min(PENTA.length - 3, Math.max(0, (streak || 1) - 1));
    playTone(PENTA[idx], 0.14, 'triangle', 0, 0.13);
    playTone(PENTA[idx + 1], 0.16, 'triangle', 0.07, 0.13);
    playTone(PENTA[idx + 2], 0.28, 'sine', 0.14, 0.15);
    if (streak >= 3) {
      playTone(1318.5, 0.18, 'sine', 0.22, 0.11);
      playTone(1567.98, 0.28, 'sine', 0.30, 0.1);
    }
  }

  // Playful soft rubbery boing (never harsh!)
  const sfxWrong = () => {
    playTone(320, 0.18, 'sine', 0, 0.1, 210);
    playTone(250, 0.22, 'triangle', 0.12, 0.08, 220);
  };

  // Victory fanfare
  const sfxFanfare = () => {
    playTone(523.25, 0.14, 'triangle', 0, 0.13);
    playTone(659.25, 0.14, 'triangle', 0.1, 0.13);
    playTone(783.99, 0.14, 'triangle', 0.2, 0.13);
    playTone(1046.5, 0.45, 'sine', 0.3, 0.16);
    playTone(1318.5, 0.35, 'sine', 0.38, 0.09);
  };

  // Pack-opening riser + foil rip + card flip + rarity sparkle burst
  const sfxPackRiser = () => {
    playTone(220, 0.55, 'triangle', 0, 0.09, 680);
    playTone(440, 0.55, 'sine', 0.05, 0.05, 1120);
  };
  const sfxFoilRip = () => {
    playNoiseBurst(0.22, 2400, 0, 0.16);
    playNoiseBurst(0.14, 4200, 0.06, 0.1);
    playTone(680, 0.12, 'triangle', 0.12, 0.08, 1200);
  };
  const sfxCardFlip = () => {
    playNoiseBurst(0.08, 1400, 0, 0.07);
    playTone(520, 0.1, 'sine', 0.02, 0.06, 860);
  };
  const sfxDuplicate = () => {
    playTone(987.77, 0.1, 'sine', 0, 0.09);
    playTone(1318.5, 0.16, 'sine', 0.08, 0.09);
  };
  function sfxReveal(rarity) {
    if (rarity === 'UR') {
      [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        playTone(f, 0.36, i % 2 === 0 ? 'triangle' : 'sine', i * 0.065, 0.13);
      });
    } else if (rarity === 'SSR') {
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
        playTone(f, 0.3, 'triangle', i * 0.07, 0.12);
      });
    } else if (rarity === 'SR') {
      playTone(523.25, 0.16, 'triangle', 0, 0.11);
      playTone(659.25, 0.18, 'triangle', 0.08, 0.11);
      playTone(987.77, 0.28, 'sine', 0.16, 0.12);
    } else {
      playTone(659.25, 0.14, 'sine', 0, 0.09);
      playTone(880, 0.2, 'sine', 0.09, 0.09);
    }
  }

  // Gentle soft lo-fi/chiptune background beat (OFF by default)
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
    if (!confettiCanvas) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function launchConfetti(count, colorsOverride) {
    if (!confettiCtx) return;
    const colors = colorsOverride || ['#e5534b', '#f5a623', '#1e9e75', '#2c7be5', '#ec6fa9', '#ffe066'];
    const cx = window.innerWidth / 2;
    const cy = Math.min(280, window.innerHeight * 0.36);
    for (let i = 0; i < (count || 24); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 3 + Math.random() * 7;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 3.8,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * 360,
        vr: (Math.random() - 0.5) * 14,
        life: 58 + Math.random() * 22,
      });
    }
    if (!animId) tickConfetti();
  }
  function tickConfetti() {
    if (!confettiCtx) return;
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.19;
      p.rot += p.vr;
      p.life -= 1;
      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate((p.rot * Math.PI) / 180);
      confettiCtx.fillStyle = p.color;
      confettiCtx.globalAlpha = Math.max(0, Math.min(1, p.life / 30));
      confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      confettiCtx.restore();
    }
    animId = particles.length > 0 ? window.requestAnimationFrame(tickConfetti) : null;
  }

  // ==================== 原有教学 SVG 插画 ====================
  function svgMascot() {
    return `<svg viewBox="0 0 120 120" class="hero-mascot" aria-label="羊城小五羊">
      <circle cx="60" cy="60" r="54" fill="#fff7e6" stroke="#f0c078" stroke-width="4"/>
      <path d="M36 42 C24 30, 30 16, 42 22 C46 24, 46 32, 42 36" fill="#f3b664" stroke="#b97b2c" stroke-width="3" stroke-linecap="round"/>
      <path d="M84 42 C96 30, 90 16, 78 22 C74 24, 74 32, 78 36" fill="#f3b664" stroke="#b97b2c" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="40" r="24" fill="#ffffff" stroke="#e5c8a2" stroke-width="3"/>
      <circle cx="40" cy="52" r="14" fill="#ffffff" stroke="#e5c8a2" stroke-width="2.5"/>
      <circle cx="80" cy="52" r="14" fill="#ffffff" stroke="#e5c8a2" stroke-width="2.5"/>
      <ellipse cx="60" cy="64" rx="26" ry="22" fill="#ffe9d2" stroke="#d5ab81" stroke-width="2.5"/>
      <ellipse cx="44" cy="68" rx="6" ry="4" fill="#f7a6a1" opacity="0.7"/>
      <ellipse cx="76" cy="68" rx="6" ry="4" fill="#f7a6a1" opacity="0.7"/>
      <circle cx="50" cy="60" r="3.6" fill="#2b2118"/>
      <circle cx="70" cy="60" r="3.6" fill="#2b2118"/>
      <circle cx="51.2" cy="58.6" r="1.3" fill="#fff"/>
      <circle cx="71.2" cy="58.6" r="1.3" fill="#fff"/>
      <path d="M54 70 Q60 76 66 70" fill="none" stroke="#a65b3a" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="24" r="7" fill="#e5534b"/>
      <circle cx="53" cy="27" r="5" fill="#ec6a62"/>
      <circle cx="67" cy="27" r="5" fill="#ec6a62"/>
      <circle cx="60" cy="24" r="2.6" fill="#ffd166"/>
      <path d="M40 86 Q60 98 80 86 L76 96 Q60 105 44 96 Z" fill="#1e9e75"/>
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
    if (id === 'cube') {
      return `<svg viewBox="0 0 140 120" width="140" height="120" aria-label="正方体">
        <polygon points="40,40 90,40 90,90 40,90" fill="#ffd97d" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="40,40 62,22 112,22 90,40" fill="#fff0b8" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="90,40 112,22 112,72 90,90" fill="#e6b64c" stroke="#b97b1e" stroke-width="3" stroke-linejoin="round"/>
      </svg>`;
    }
    if (id === 'cuboid') {
      return `<svg viewBox="0 0 160 120" width="156" height="118" aria-label="长方体">
        <polygon points="20,46 112,46 112,92 20,92" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="20,46 48,26 140,26 112,46" fill="#d3ecff" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="112,46 140,26 140,72 112,92" fill="#63a8e5" stroke="#2b6cb0" stroke-width="3" stroke-linejoin="round"/>
      </svg>`;
    }
    if (id === 'cylinder') {
      return `<svg viewBox="0 0 140 120" width="136" height="116" aria-label="圆柱">
        <path d="M36,30 L36,88 A34,14 0 0,0 104,88 L104,30 Z" fill="#8ee3c0" stroke="#1b7f5e" stroke-width="3" stroke-linejoin="round"/>
        <ellipse cx="70" cy="30" rx="34" ry="14" fill="#c9f7e3" stroke="#1b7f5e" stroke-width="3"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 140 120" width="136" height="116" aria-label="球">
      <defs><radialGradient id="bGrad" cx="38%" cy="32%" r="65%"><stop offset="0%" stop-color="#ffd5d2"/><stop offset="60%" stop-color="#e5534b"/><stop offset="100%" stop-color="#a82c26"/></radialGradient></defs>
      <circle cx="70" cy="60" r="42" fill="url(#bGrad)" stroke="#9e2a25" stroke-width="3"/>
      <ellipse cx="55" cy="42" rx="11" ry="6" fill="rgba(255,255,255,0.45)" transform="rotate(-28 55 42)"/>
    </svg>`;
  }

  function svgShape2D(id) {
    if (id === 'rect') return `<svg viewBox="0 0 160 110" width="156" height="106" aria-label="长方形"><rect x="18" y="24" width="124" height="64" rx="4" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="4" stroke-linejoin="round"/></svg>`;
    if (id === 'square') return `<svg viewBox="0 0 120 110" width="120" height="106" aria-label="正方形"><rect x="24" y="18" width="72" height="72" rx="4" fill="#ffd97d" stroke="#b97b1e" stroke-width="4" stroke-linejoin="round"/></svg>`;
    if (id === 'triangle') return `<svg viewBox="0 0 140 110" width="136" height="106" aria-label="三角形"><polygon points="70,14 122,94 18,94" fill="#ffa8a1" stroke="#c53b34" stroke-width="4" stroke-linejoin="round"/></svg>`;
    if (id === 'circle') return `<svg viewBox="0 0 120 110" width="120" height="106" aria-label="圆"><circle cx="60" cy="55" r="40" fill="#8ee3c0" stroke="#1b7f5e" stroke-width="4"/></svg>`;
    return `<svg viewBox="0 0 160 110" width="156" height="106" aria-label="平行四边形"><polygon points="44,24 142,24 116,88 18,88" fill="#d5b8ff" stroke="#6c3fb3" stroke-width="4" stroke-linejoin="round"/></svg>`;
  }

  function svgCroc() {
    return `<svg viewBox="0 0 80 56" class="compare-croc" aria-hidden="true">
      <path d="M6,28 L66,6 L54,28 L66,50 Z" fill="#32b67a" stroke="#176e47" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="32" cy="18" r="4.5" fill="#fff"/><circle cx="32" cy="18" r="2.2" fill="#1b2b20"/>
      <path d="M44,19 L49,25 L54,16 M44,37 L49,31 L54,40" fill="none" stroke="#fff" stroke-width="2.5"/>
    </svg>`;
  }

  function svgMathPosition(scene) {
    if (scene === '上') {
      return `<svg viewBox="0 0 200 130" width="210" height="136">
        <rect x="0" y="0" width="200" height="130" rx="14" fill="#e9f6ff"/>
        <rect x="88" y="68" width="24" height="50" fill="#9c6b3b"/>
        <circle cx="100" cy="64" r="34" fill="#52b788"/>
        <text x="100" y="28" text-anchor="middle" font-size="26">🐦</text>
      </svg>`;
    }
    if (scene === '下') {
      return `<svg viewBox="0 0 200 130" width="210" height="136">
        <rect x="0" y="0" width="200" height="130" rx="14" fill="#fff6e6"/>
        <rect x="44" y="54" width="112" height="14" rx="4" fill="#d09c60"/>
        <rect x="52" y="68" width="10" height="50" fill="#b07c44"/>
        <rect x="138" y="68" width="10" height="50" fill="#b07c44"/>
        <text x="100" y="106" text-anchor="middle" font-size="28">🐱</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 220 120" width="220" height="120">
      <rect x="0" y="0" width="220" height="120" rx="14" fill="#fff7e6"/>
      <text x="48" y="72" text-anchor="middle" font-size="36" opacity="${scene === '左' ? '1' : '0.35'}">🫖</text>
      <text x="110" y="74" text-anchor="middle" font-size="40">🥟</text>
      <text x="172" y="72" text-anchor="middle" font-size="36" opacity="${scene === '右' ? '1' : '0.35'}">🥧</text>
      <text x="48" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">茶壶</text>
      <text x="110" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">蒸笼</text>
      <text x="172" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="#8a6c4c">蛋挞</text>
    </svg>`;
  }

  function svgRoomPrep(scene) {
    if (scene === 'in') {
      return `<svg viewBox="0 0 200 130" width="210" height="136" aria-label="in scene">
        <rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/>
        <rect x="64" y="54" width="72" height="58" rx="6" fill="#d9a566" stroke="#8f6330" stroke-width="3"/>
        <text x="100" y="88" text-anchor="middle" font-size="30">🐱</text>
        <rect x="60" y="74" width="80" height="40" rx="4" fill="#e6b87d" stroke="#8f6330" stroke-width="3" opacity="0.9"/>
      </svg>`;
    }
    if (scene === 'on') {
      return `<svg viewBox="0 0 200 130" width="210" height="136" aria-label="on scene">
        <rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/>
        <rect x="44" y="64" width="112" height="14" rx="4" fill="#c99557" stroke="#8a5f2e" stroke-width="2.5"/>
        <rect x="52" y="78" width="10" height="40" fill="#a8763e"/>
        <rect x="138" y="78" width="10" height="40" fill="#a8763e"/>
        <text x="100" y="58" text-anchor="middle" font-size="32">📘</text>
      </svg>`;
    }
    if (scene === 'under') {
      return `<svg viewBox="0 0 200 130" width="210" height="136" aria-label="under scene">
        <rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/>
        <rect x="44" y="48" width="112" height="14" rx="4" fill="#c99557" stroke="#8a5f2e" stroke-width="2.5"/>
        <rect x="52" y="62" width="10" height="54" fill="#a8763e"/>
        <rect x="138" y="62" width="10" height="54" fill="#a8763e"/>
        <text x="100" y="106" text-anchor="middle" font-size="30">⚽</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 200 130" width="210" height="136" aria-label="behind scene">
      <rect x="0" y="0" width="200" height="130" rx="14" fill="#eef4ff"/>
      <text x="122" y="64" text-anchor="middle" font-size="34">🎒</text>
      <rect x="66" y="46" width="58" height="68" rx="6" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="3"/>
      <rect x="58" y="88" width="74" height="12" rx="4" fill="#63a8e5" stroke="#2b6cb0" stroke-width="2.5"/>
    </svg>`;
  }

  // ==================== 工具函数 ====================
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function badgeById(id) {
    return DATA.BALANCE.badges.find((b) => b.id === id);
  }
  function unitById(id) {
    return DATA.UNITS.find((u) => u.id === id);
  }
  function cardById(id) {
    return DATA.CARDS.find((c) => c.id === id);
  }
  function seriesById(id) {
    return DATA.CARD_SERIES.find((s) => s.id === id);
  }
  function semById(id) {
    return DATA.SEMESTERS.find((s) => s.id === id);
  }
  function subjById(id) {
    return DATA.SUBJECTS.find((s) => s.id === id);
  }
  function ownedCardCount(progress) {
    return DATA.CARDS.filter((c) => (progress.cards && progress.cards[c.id]) > 0).length;
  }

  function persist() {
    writeSave(engine.serialize());
  }

  function starsText(n) {
    let s = '';
    for (let i = 0; i < 3; i++) s += i < n ? '⭐' : '☆';
    return s;
  }

  function clearToast() {
    toastText = '';
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function showToast(msg) {
    toastText = msg;
    if (toastTimer) window.clearTimeout(toastTimer);
    render();
    toastTimer = window.setTimeout(() => {
      toastText = '';
      toastTimer = null;
      render();
    }, 2600);
  }

  function sumStats(units, unitStats) {
    let earned = 0;
    let done = 0;
    const maxStars = units.length * 3;
    for (const u of units) {
      const st = unitStats && unitStats[u.id];
      if (st && st.stars > 0) {
        earned += st.stars;
        done += 1;
      }
    }
    return { earned, done, total: units.length, maxStars };
  }

  // ==================== 顶部导航栏 ====================
  function renderTopBar(state) {
    const p = state.progress;
    const streak = state.run ? state.run.streak : 0;
    const owned = ownedCardCount(p);
    return `
      <header class="topbar">
        <button class="topbar-brand" data-action="nav-brand" title="回到年级选择">
          <span>🌺</span><span>羊城小状元</span>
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
          ${state.phase === 'playing' ? `<button class="icon-btn" data-action="pause" aria-label="暂停">⏸</button>` : ''}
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
        <div style="font-size:12px;color:#8a5600;">第 ${ar.index + 1} / ${ar.deck.length} 题</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn-primary btn-sm" data-action="resume-saved">继续闯关</button>
        <button class="btn-secondary btn-sm" data-action="discard-saved">重开</button>
      </div>
    </div>`;
  }

  // ==================== Step 1: 年级选择（Landing Screen） ====================
  function renderGradeStep(state) {
    const p = state.progress;
    const g1Units = engine.getUnitsFor(1, 'all', 'all');
    const g1Stat = sumStats(g1Units, p.unitStats);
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
              <span>✨ 已点亮 ${g1Stat.done}/${g1Stat.total} 单元</span>
              <span>⭐ ${g1Stat.earned}/${g1Stat.maxStars}</span>
            </div>
            <div class="grade-cta">进入学习 ➜</div>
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
      ${renderTopBar(state)}
      <section class="hero">
        ${svgMascot()}
        <div class="hero-copy">
          <h1>早茶闯关记 v3</h1>
          <p>广州小学新教材逐单元闯关，答对赢闯关币抽原创盲盒卡！</p>
          <div class="curriculum-tags">
            <span class="tag-chip">📕 新统编版语文</span>
            <span class="tag-chip">📗 新人教版数学</span>
            <span class="tag-chip">📘 广州版英语口语</span>
          </div>
          ${quickResume}
        </div>
      </section>
      ${renderResumeBanner()}
      <div class="step-heading">
        <span class="step-badge">第 1 步</span>
        <h2>选择年级</h2>
      </div>
      <div class="grade-grid">${gradeCards}</div>
      <section class="promo-strip" data-action="open-gacha">
        <div class="promo-left">
          <span class="promo-icons">🥚⚡🛰️</span>
          <div>
            <strong>盲盒奖品卡册（${ownedCardCount(p)}/${DATA.CARDS.length}）</strong>
            <div class="promo-sub">当前拥有 <b>${p.coins}</b> 闯关币 · 50 币抽 1 包，200 币五连必出 SR+！</div>
          </div>
        </div>
        <span class="promo-btn">${p.coins >= DATA.BALANCE.economy.singlePackCost ? '去抽盲盒 ➜' : '逛逛卡册 ➜'}</span>
      </section>
      <section class="mini-badges">
        <div class="section-label" style="margin:0 0 10px;">🏅 我的羊城小徽章（${p.badges.length} / ${DATA.BALANCE.badges.length}）</div>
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
      const isLast = p.semester === s.id;
      return `
        <button class="big-choice-card sem-${s.id} ${isLast ? 'remembered' : ''}" data-action="pick-sem" data-sem="${s.id}">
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
      ${renderTopBar(state)}
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">一年级</span>
      </nav>
      <div class="step-heading">
        <span class="step-badge">第 2 步</span>
        <h2>选择上 / 下学期</h2>
      </div>
      <div class="semester-grid">${semCards}</div>
      <div class="step-hint-card">
        <span>💡 小提示：</span>
        <span>两个学期都包含 <b>语文</b>、<b>数学</b>、<b>英语</b> 三个独立科目；下册还收录了人民币欢乐购物街和房间方位捉迷藏哦！</span>
      </div>
    `;
  }

  // ==================== Step 3: 独立科目选择（严格分科） ====================
  function renderSubjectStep(state) {
    const p = state.progress;
    const sem = semById(p.semester) || DATA.SEMESTERS[0];

    const subjCards = DATA.SUBJECTS.map((sub) => {
      const units = engine.getUnitsFor(1, sem.id, sub.id);
      const st = sumStats(units, p.unitStats);
      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      const extraCount = units.filter((u) => u.isExtra).length;
      const note =
        sub.id === 'en' && sem.id === '1B'
          ? '已核实核心 U3–U6（U1–U2 待补）'
          : extraCount > 0
            ? `含 ${extraCount} 个趣味拓展单元`
            : `${st.total} 个教材同步单元`;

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
          <div class="choice-foot">
            <span>已点亮 ${st.done}/${st.total}</span>
            <span>⭐ ${st.earned}/${st.maxStars}</span>
          </div>
          <div class="subj-card-cta">进入${esc(sub.name)}单元 ➜</div>
        </button>`;
    }).join('');

    return `
      ${renderTopBar(state)}
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <button class="crumb-btn" data-action="nav-to" data-step="semester">一年级</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">${esc(sem.short)}</span>
      </nav>
      <div class="step-heading">
        <span class="step-badge">第 3 步</span>
        <h2>选择独立科目（${esc(sem.label)}）</h2>
      </div>
      <div class="subject-grid">${subjCards}</div>
      <div class="mix-strip">
        <div>
          <strong>🐐 想来一局跨学科热身？</strong>
          <div style="font-size:12px;color:var(--gz-sub);">${esc(sem.short)}语数英随机轮流上桌，不含拓展钟表</div>
        </div>
        <button class="btn-secondary btn-sm" data-action="start-mode" data-mode="mix">全科随机挑战</button>
      </div>
    `;
  }

  // ==================== Step 4: 专属单元列表（严格单一科目） ====================
  function renderUnitsStep(state) {
    const p = state.progress;
    const sem = semById(p.semester) || DATA.SEMESTERS[0];
    const subj = subjById(p.subject) || DATA.SUBJECTS[0];
    const units = engine.getUnitsFor(1, sem.id, subj.id);
    const st = sumStats(units, p.unitStats);
    const diff = p.difficulty;

    const semSwitch = DATA.SEMESTERS.map(
      (s) => `<button class="quick-pill ${sem.id === s.id ? 'active' : ''}" data-action="switch-sem" data-sem="${s.id}">${s.icon} ${esc(s.short)}</button>`
    ).join('');
    const subjSwitch = DATA.SUBJECTS.map(
      (s) => `<button class="quick-pill subj-${s.id} ${subj.id === s.id ? 'active' : ''}" data-action="switch-subj" data-subj="${s.id}">${s.icon} ${esc(s.name)}</button>`
    ).join('');

    const diffButtons = Object.entries(DATA.BALANCE.difficulties)
      .map(([key, cfg]) => `
        <button class="diff-btn ${diff === key ? 'active' : ''}" data-action="set-diff" data-diff="${key}">
          <span class="diff-name">${esc(cfg.label)}</span>
          <span class="diff-desc">${cfg.roundLength} 题</span>
        </button>`)
      .join('');

    const unitCardsHtml = units.map((u) => {
      const us = p.unitStats && p.unitStats[u.id];
      const stars = us ? us.stars : 0;
      const isCleared = stars >= 1;
      return `
        <button class="unit-card ${u.subject} ${u.isExtra ? 'extra' : ''} ${isCleared ? 'cleared' : ''}" data-action="start-unit" data-unit="${u.id}">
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
            <span>${isCleared ? `最佳 ${us.bestAccuracy}%` : '首次通关 +40 币'}</span>
            <span class="unit-go">开始 ➜</span>
          </div>
        </button>`;
    }).join('');

    const enNotice = subj.id === 'en' && sem.id === '1B'
      ? `<div class="step-hint-card" style="margin-top:12px;"><span>📝 说明：</span><span>广州出版社《英语口语》下册 Unit 1–2 公开目录暂未核实到精确标题，未作编造；当前收录已核实核心单元 U3–U6。</span></div>`
      : '';

    return `
      ${renderTopBar(state)}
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
        <button class="btn-primary btn-sm" data-action="start-mode" data-mode="${subj.id}">本学科随机闯关</button>
      </section>
      <div class="quick-switch-bar">
        <div class="quick-group">${subjSwitch}</div>
        <div class="quick-group">${semSwitch}</div>
      </div>
      <div class="diff-row">${diffButtons}</div>
      <div class="unit-grid">${unitCardsHtml}</div>
      ${enNotice}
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
    if (v.type === 'compare') {
      return `<div class="compare-visual"><div class="compare-box">${v.left}</div>${svgCroc()}<div class="compare-box">${v.right}</div></div>`;
    }
    if (v.type === 'placevalue') {
      const tb = Array.from({ length: Math.min(9, v.tens) }, () => `<span class="bead tens"></span>`).join('');
      const ob = Array.from({ length: Math.min(9, v.ones) }, () => `<span class="bead ones"></span>`).join('');
      return `<div class="abacus">
        <div class="abacus-col"><div class="abacus-rod">${tb}</div><span class="abacus-lbl">十位（${v.tens}）</span></div>
        <div class="abacus-col"><div class="abacus-rod">${ob}</div><span class="abacus-lbl">个位（${v.ones}）</span></div>
      </div>`;
    }
    if (v.type === 'column') {
      const t1 = Math.floor(v.a / 10), o1 = v.a % 10;
      const t2 = Math.floor(v.b / 10), o2 = v.b % 10;
      return `<div class="col-math">
        <span></span><span>${t1}</span><span>${o1}</span>
        <span>${v.op}</span><span>${t2}</span><span>${o2}</span>
        <span class="line"></span>
        <span></span><span>?</span><span>?</span>
      </div>`;
    }
    if (v.type === 'shop') {
      return `<div class="shop-stage">
        <div class="shop-tag"><div style="font-size:38px;">${v.item.emoji}</div><div style="font-size:14px;font-weight:900;">${esc(v.item.name)} · ${v.item.price}元</div></div>
        <span style="font-size:20px;font-weight:900;">← 付款</span>
        <div class="shop-bill">💴 ${v.pay} 元</div>
      </div>`;
    }
    if (v.type === 'position') return svgMathPosition(v.scene);
    if (v.type === 'room_prep') return svgRoomPrep(v.scene);
    if (v.type === 'clock') return svgClock(v.hour, v.minute);
    if (v.type === 'shape3d') return svgShape3D(v.shapeId);
    if (v.type === 'shape2d') return svgShape2D(v.shapeId);
    return '';
  }

  // ==================== 答题界面 ====================
  function renderPlaying(state) {
    const r = state.run;
    const q = r.currentQuestion;
    if (!q) return renderHomeRouter(state);
    const pct = Math.min(100, Math.round((r.index / Math.max(1, r.total)) * 100));
    const fb = r.lastFeedback;
    const meta = r.unitId ? unitById(r.unitId) : null;
    const headerLabel = meta ? `${meta.icon} ${meta.code} ${meta.title}` : `${MODE_META[r.mode].icon} ${MODE_META[r.mode].name}`;

    const stageInner = `
      ${q.colorSwatch ? `<div class="color-swatch-big" style="background:${esc(q.colorSwatch)};"></div>` : q.emoji && !q.visual ? `<div class="q-emoji-big">${q.emoji}</div>` : ''}
      ${q.visual ? renderMathVisual(q) : ''}
      ${q.bigDisplay ? `<div class="q-big-text ${q.isPoem ? 'poem' : ''}">${esc(q.bigDisplay)}</div>` : ''}
    `;

    const optsHtml = q.options
      .map((opt, idx) => {
        let cls = 'opt-btn';
        if (q.subject === 'en') cls += ' balloon';
        if (fb) {
          if (String(opt.value) === String(fb.answer)) cls += ' correct';
          else if (String(opt.value) === String(fb.chosen) && !fb.correct) cls += ' wrong';
        }
        return `<button class="${cls}" data-action="answer" data-idx="${idx}" data-value="${esc(opt.value)}" ${fb ? 'disabled' : ''}>
          ${opt.swatch ? `<span class="opt-swatch" style="background:${esc(opt.swatch)};"></span>` : ''}
          <span>${esc(opt.label)}</span>
        </button>`;
      })
      .join('');

    const feedbackHtml = fb
      ? `<div class="feedback-panel ${fb.correct ? 'ok' : 'try'}">
          <div class="feedback-title">
            <span>${fb.correct ? (fb.reward ? fb.reward.emoji : '🌟') : '💛'}</span>
            <span>${esc(fb.praise)}</span>
            ${fb.correct ? `<span class="pill">+${fb.starsGained}⭐${fb.comboBonus ? ' 连击!' : ''}</span>` : ''}
          </div>
          <div class="feedback-hint">${fb.correct ? (fb.reward ? `端上一笼「${esc(fb.reward.name)}」！ ` : '') : `正确答案是「${esc(fb.answer)}」，待会再练一次！ `}${esc(fb.hint)}</div>
          ${fb.newBadges && fb.newBadges.length ? `<div style="font-size:13px;font-weight:800;color:#b93822;">🎉 解锁徽章：${fb.newBadges.map((id) => { const b = badgeById(id); return b ? `${b.icon} ${b.name}` : id; }).join('、')}</div>` : ''}
          <button class="btn-primary" data-action="next">${r.index + 1 >= r.total ? '看看我的成绩单 🏆' : '下一题 ➜'}</button>
        </div>`
      : '';

    const trayHtml = r.dimsum.length
      ? r.dimsum.map((d) => `<span class="dimsum-icon" title="${esc(d.name)}">${d.emoji}</span>`).join('')
      : `<span style="font-weight:600;opacity:0.75;">答对就会冒出热腾腾的早茶点心哦～</span>`;

    return `
      ${renderTopBar(state)}
      <section class="game-card subj-${q.subject}">
        <div class="progress-wrap">
          <div class="progress-meta">
            <span class="progress-title">${esc(headerLabel)} · ${r.index + 1}/${r.total}</span>
            <span>本局 ⭐ ${r.starsEarned}</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="question-top">
          <div><span class="q-tag ${q.subject}">${esc(q.tag)}</span>${q.isRetry ? `<span class="q-tag retry">🔁 再练一次</span>` : ''}</div>
          <button class="icon-btn" data-action="speak">🔊 再读</button>
        </div>
        <div class="q-prompt">${esc(q.prompt)}</div>
        <div class="q-stage">${stageInner}</div>
        <div class="options-grid">${optsHtml}</div>
        ${feedbackHtml}
      </section>
      <div class="dimsum-tray"><span>点心托盘：</span>${trayHtml}</div>
    `;
  }

  // ==================== 结算界面 ====================
  function renderSettled(state) {
    const r = state.run;
    const s = r.summary;
    const p = state.progress;
    const unitStars = s.unitStars != null ? s.unitStars : (s.accuracy >= 100 ? 3 : s.accuracy >= 80 ? 2 : s.accuracy >= 60 ? 1 : 0);
    const cb = s.coinBreakdown || { base: s.coinsEarned || 0, combo: 0, firstClear: 0 };
    const packCost = DATA.BALANCE.economy.singlePackCost;
    const canAfford = p.coins >= packCost;

    const breakdownParts = [`基础 +${cb.base}`];
    if (cb.combo > 0) breakdownParts.push(`连击 +${cb.combo}`);
    if (cb.firstClear > 0) breakdownParts.push(`首通 +${cb.firstClear}`);

    const historyHtml = p.history
      .map((h, i) => `
        <div class="history-row">
          <span>${i === 0 ? '🆕 ' : ''}${esc(h.unitLabel || (MODE_META[h.mode] ? MODE_META[h.mode].icon + ' ' + MODE_META[h.mode].name : h.mode))}</span>
          <span><strong>${h.correct}/${h.total}</strong>（${h.accuracy}%） · ⭐${h.starsEarned}</span>
        </div>`)
      .join('');

    return `
      ${renderTopBar(state)}
      <section class="card-panel">
        <div style="font-size:48px;line-height:1.1;">${s.accuracy >= 85 ? '🏆' : '🎉'}</div>
        ${r.unitId ? `<div style="font-size:28px;margin-top:4px;">${starsText(unitStars)}</div>` : ''}
        <h2 style="margin:8px 0 4px;font-size:22px;color:var(--gz-kapok-dark);">${s.accuracy >= 90 ? '羊城小状元就是你！' : s.accuracy >= 70 ? '非常棒，再接再厉！' : '很努力啦，继续加油！'}</h2>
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
          ${r.dimsum.map((d) => `<span class="dimsum-icon" title="${esc(d.name)}">${d.emoji}</span>`).join('') || '<span>下次一定拿满点心！</span>'}
        </div>
        ${r.newBadges.length ? `<div style="margin:10px 0;padding:10px;background:#fff2cc;border:2px solid #f4c95d;border-radius:16px;font-size:14px;font-weight:800;">🎉 新徽章：${r.newBadges.map((id) => { const b = badgeById(id); return b ? `${b.icon} ${esc(b.name)}` : id; }).join('  ')}</div>` : ''}
        <div class="section-label" style="text-align:left;margin-top:12px;">📜 最近 5 局成绩</div>
        <div class="history-list">${historyHtml || '<div style="font-size:13px;color:var(--gz-sub);">暂无记录</div>'}</div>
        <div class="btn-row">
          <button class="btn-primary" data-action="replay" data-mode="${r.mode}" data-unit="${r.unitId || ''}">再来一局 🔁</button>
          <button class="btn-secondary" data-action="go-units">回单元列表</button>
          <button class="btn-secondary" data-action="go-home">回年级首页</button>
        </div>
      </section>
    `;
  }

  // ==================== 盲盒商店 & 卡册页面 ====================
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
          <div class="tgc-art">
            ${isOwned ? CARDS_MOD.renderCardArt(card.id) : CARDS_MOD.renderLockedArt(card.rarity)}
          </div>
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
            <div class="pack-actions">
              <button class="btn-secondary btn-sm" data-action="close-pack">先收起来</button>
            </div>
          </div>
        </div>`;
    }

    // reveal stage
    const results = packSession.result.results;
    const allFlipped = packSession.flipped.every(Boolean);
    const totalRefund = packSession.result.totalRefund;

    const flipCardsHtml = results.map((res, idx) => {
      const flipped = packSession.flipped[idx];
      const rMeta = RARITY_META[res.rarity];
      return `
        <div class="flip-slot ${results.length === 1 ? 'single' : ''} ${flipped ? 'flipped' : ''}" data-action="flip-card" data-idx="${idx}">
          <div class="flip-inner">
            <div class="flip-back" style="background:${ser.packColor};">
              <span class="flip-back-icon">${ser.icon}</span>
              <span class="flip-back-txt">点我翻开</span>
              <span class="rarity-pill r-${res.rarity}" style="margin-top:6px;">${rMeta.label} 光芒</span>
            </div>
            <div class="flip-front">
              ${renderCollectibleCard(res.card, res.countAfter, { isNew: res.isNew, refund: res.refund })}
            </div>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="overlay-backdrop pack-backdrop">
        <div class="pack-reveal-box">
          <h2>🎉 ${esc(ser.name)} · 开箱惊喜</h2>
          <div class="reveal-grid ${results.length === 1 ? 'single' : 'five'}">${flipCardsHtml}</div>
          ${allFlipped && totalRefund > 0 ? `<div class="refund-summary">重复卡牌已自动转化为 <b>+${totalRefund} 闯关币</b>！</div>` : ''}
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
          <div class="pack-art" style="background:${ser.packColor};">
            <div class="pack-art-sheen"></div>
            <span class="pack-art-icon">${ser.icon}</span>
            <span class="pack-art-badge">${sOwned}/${sCards.length}</span>
          </div>
          <div class="pack-info">
            <div class="pack-title">${esc(ser.name)}</div>
            <div class="pack-desc">${esc(ser.desc)}</div>
            <div class="pack-odds">R 60% · SR 28% · SSR 9% · UR 3%</div>
            <div class="pack-btns">
              <button class="btn-draw-one ${can1 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="1" ${can1 ? '' : 'disabled'}>
                单抽 🪙${eco.singlePackCost}
              </button>
              <button class="btn-draw-five ${can5 ? '' : 'disabled'}" data-action="draw-pack" data-series="${ser.id}" data-count="5" ${can5 ? '' : 'disabled'}>
                五连 🪙${eco.fivePackCost} <span>必出SR+</span>
              </button>
            </div>
          </div>
        </div>`;
    }).join('');

    return `
      ${renderTopBar(state)}
      <div class="reward-nav">
        <button class="btn-secondary btn-sm" data-action="close-overlay">← 返回学习</button>
        <div class="reward-tabs">
          <button class="rtab active" data-action="open-gacha">🎁 盲盒抽卡</button>
          <button class="rtab" data-action="open-album">🃏 我的卡册 (${owned}/${DATA.CARDS.length})</button>
        </div>
      </div>
      <section class="wallet-bar">
        <div>
          <div class="wallet-label">我的闯关币余额</div>
          <div class="wallet-coins">🪙 ${p.coins}</div>
        </div>
        <div class="wallet-tips">
          <span>3★ +60币 · 首通 +40币</span>
          <span>重复自动返币：R+10 / SR+25 / SSR+60 / UR+120</span>
        </div>
      </section>
      <div class="pack-list">${seriesHtml}</div>
    `;
  }

  function renderAlbumPage(state) {
    const p = state.progress;
    const owned = ownedCardCount(p);
    const filtered = DATA.CARDS.filter((c) => albumFilter === 'all' || c.series === albumFilter);

    const tabs = [
      { id: 'all', label: `全部 (${DATA.CARDS.length})` },
      ...DATA.CARD_SERIES.map((s) => ({ id: s.id, label: `${s.icon} ${s.short}` })),
    ].map((t) => `<button class="subj-tab ${albumFilter === t.id ? 'active' : ''}" data-action="filter-album" data-filter="${t.id}">${esc(t.label)}</button>`).join('');

    const cardsHtml = filtered.map((c) => renderCollectibleCard(c, p.cards[c.id] || 0, { compact: true })).join('');

    return `
      ${renderTopBar(state)}
      <div class="reward-nav">
        <button class="btn-secondary btn-sm" data-action="close-overlay">← 返回学习</button>
        <div class="reward-tabs">
          <button class="rtab" data-action="open-gacha">🎁 盲盒抽卡</button>
          <button class="rtab active" data-action="open-album">🃏 我的卡册 (${owned}/${DATA.CARDS.length})</button>
        </div>
      </div>
      <div class="subj-tabs">${tabs}</div>
      <div class="album-grid">${cardsHtml}</div>
      <div class="step-hint-card" style="margin-top:12px;">
        <span>✨ 图鉴小贴士：</span>
        <span>点击已拥有的卡牌可以放大欣赏动态全息闪耀效果！</span>
      </div>
    `;
  }

  function renderInspectModal(state) {
    if (!inspectCardId) return '';
    const card = cardById(inspectCardId);
    if (!card) return '';
    const count = (state.progress.cards && state.progress.cards[card.id]) || 0;
    const ser = seriesById(card.series);
    const rMeta = RARITY_META[card.rarity];
    return `
      <div class="overlay-backdrop" data-action="close-inspect-bg">
        <div class="inspect-modal rarity-${card.rarity}" id="inspect-card-stage">
          <div class="inspect-glare" id="inspect-glare"></div>
          <div class="inspect-top">
            <span class="rarity-pill r-${card.rarity}">${rMeta.label} · ${rMeta.name}</span>
            <span class="inspect-series">${ser ? ser.icon + ' ' + esc(ser.short) : ''}</span>
          </div>
          <div class="inspect-art">${CARDS_MOD.renderCardArt(card.id)}</div>
          <h2 class="inspect-name">${esc(card.name)}</h2>
          <div class="inspect-title">${esc(card.title)}</div>
          <p class="inspect-flavor">${esc(card.flavor)}</p>
          <div class="inspect-foot">
            <span class="pill">已拥有 ×${count}</span>
            <button class="btn-primary btn-sm" data-action="close-inspect">收好卡牌</button>
          </div>
        </div>
      </div>`;
  }

  // ==================== 弹窗：配音与音效设置 ====================
  function renderAudioModal(state) {
    const p = state.progress;
    const a = p.audioSettings || {};
    const zhVoices = rankVoices(true);
    const enVoices = rankVoices(false);

    const zhOptions = [
      `<option value="" ${!a.zhVoiceURI ? 'selected' : ''}>✨ 智能优选中文（自动挑最好听）</option>`,
      ...zhVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.zhVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`),
    ].join('');

    const enOptions = [
      `<option value="" ${!a.enVoiceURI ? 'selected' : ''}>✨ 智能优选英语（自动挑最好听）</option>`,
      ...enVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.enVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`),
    ].join('');

    const speedBtns = [
      { id: 'slow', label: '慢速' },
      { id: 'normal', label: '正常' },
      { id: 'brisk', label: '轻快' },
    ].map((sp) => `<button class="speed-btn ${a.speed === sp.id ? 'active' : ''}" data-action="set-speed" data-speed="${sp.id}">${sp.label}</button>`).join('');

    return `<div class="overlay-backdrop" data-action="close-audio-bg"><div class="modal-box audio-modal">
      <h2>🎧 配音与音效设置</h2>
      <div class="audio-field">
        <label>中文朗读音色（检测到 ${zhVoices.length} 个可用语音）</label>
        <div class="voice-row">
          <select id="sel-zh-voice" data-change="zh-voice">${zhOptions}</select>
          <button class="icon-btn" data-action="test-zh-voice">▶ 试听</button>
        </div>
      </div>
      <div class="audio-field">
        <label>英语朗读音色（检测到 ${enVoices.length} 个可用语音）</label>
        <div class="voice-row">
          <select id="sel-en-voice" data-change="en-voice">${enOptions}</select>
          <button class="icon-btn" data-action="test-en-voice">▶ 试听</button>
        </div>
      </div>
      <div class="audio-field">
        <label>朗读语速</label>
        <div class="speed-group">${speedBtns}</div>
      </div>
      <div class="toggle-list">
        <button class="toggle-row" data-action="toggle-sound">
          <span>🔔 互动音效（弹出/连击/撕盲盒）</span>
          <span class="switch ${p.soundOn ? 'on' : ''}">${p.soundOn ? '开' : '关'}</span>
        </button>
        <button class="toggle-row" data-action="toggle-speech">
          <span>🗣️ 自动朗读题目与单词</span>
          <span class="switch ${p.speechOn ? 'on' : ''}">${p.speechOn ? '开' : '关'}</span>
        </button>
        <button class="toggle-row" data-action="toggle-praise">
          <span>🎉 答对语音夸奖与暖心鼓励</span>
          <span class="switch ${a.praiseVoiceOn !== false ? 'on' : ''}">${a.praiseVoiceOn !== false ? '开' : '关'}</span>
        </button>
        <button class="toggle-row" data-action="toggle-bgm">
          <span>🎵 轻快背景节奏（轻柔伴奏）</span>
          <span class="switch ${a.bgmOn ? 'on' : ''}">${a.bgmOn ? '开' : '关'}</span>
        </button>
      </div>
      <div class="btn-row" style="justify-content:flex-end;margin-top:14px;">
        <button class="btn-primary btn-sm" data-action="close-audio">完成</button>
      </div>
    </div></div>`;
  }

  function renderPausedModal() {
    return `<div class="overlay-backdrop"><div class="modal-box" style="text-align:center;">
      <h2>⏸ 喝口早茶歇一歇</h2>
      <p style="font-size:14px;color:var(--gz-sub);margin:0 0 16px;">进度已自动保存，随时可以回来继续！</p>
      <div class="btn-row">
        <button class="btn-primary" data-action="resume">继续闯关 ▶</button>
        <button class="btn-secondary" data-action="go-home">回首页（保留进度）</button>
      </div>
    </div></div>`;
  }

  function renderParentModal(state) {
    const p = state.progress;
    const rate = (sub) => {
      const s = p.bySubject[sub];
      return !s || !s.answered ? '暂无' : `${Math.round((s.correct / s.answered) * 100)}%（${s.correct}/${s.answered}）`;
    };
    const weakHtml = p.weakSpots.length
      ? p.weakSpots.map((w) => `<span class="weak-chip">${esc(w.topic)} ×${w.count}</span>`).join('')
      : '<span style="font-size:13px;color:#1e9e75;font-weight:700;">目前没有薄弱知识点，真棒！</span>';
    const doneUnits = Object.values(p.unitStats || {}).filter((u) => u.stars >= 1).length;

    return `<div class="overlay-backdrop" data-action="close-parent-bg"><div class="modal-box">
      <h2>👨‍👩‍👧 家长小看板（v3 新教材版）</h2>
      <div class="parent-stat-row"><span>今日答题</span><span>${p.today.correct} / ${p.today.answered} 题</span></div>
      <div class="parent-stat-row"><span>累计总星星</span><span>⭐ ${p.totalStars}（最高连对 ${p.bestStreak}）</span></div>
      <div class="parent-stat-row"><span>闯关币 / 卡册</span><span>🪙 ${p.coins} · 🃏 ${ownedCardCount(p)}/${DATA.CARDS.length}</span></div>
      <div class="parent-stat-row"><span>已点亮单元</span><span>${doneUnits} / ${DATA.UNITS.length} 单元</span></div>
      <div class="parent-stat-row"><span>语文（新统编版）</span><span>${rate('cn')}</span></div>
      <div class="parent-stat-row"><span>数学（新人教版）</span><span>${rate('math')}</span></div>
      <div class="parent-stat-row"><span>英语（广州口语）</span><span>${rate('en')}</span></div>
      <div class="section-label" style="margin:12px 0 4px;">需要多鼓励的小知识点</div>
      <div style="margin-bottom:12px;">${weakHtml}</div>
      <div style="font-size:12px;color:var(--gz-sub);margin-bottom:12px;">注：英语下册 U1–U2 公开目录暂未核实到原文，若孩子手头有课本拍目录即可补齐。二至六年级将在后续版本上线。</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <button class="icon-btn" data-action="open-audio">🎧 配音与音效设置</button>
      </div>
      <div class="btn-row" style="justify-content:space-between;">
        <button class="btn-secondary" style="color:#b93822;border-color:#f0b5ab;" data-action="reset-all">清空全部进度</button>
        <button class="btn-primary btn-sm" data-action="close-parent">关闭</button>
      </div>
    </div></div>`;
  }

  function renderHomeRouter(state) {
    if (navStep === 'semester') return renderSemesterStep(state);
    if (navStep === 'subject') return renderSubjectStep(state);
    if (navStep === 'units') return renderUnitsStep(state);
    return renderGradeStep(state);
  }

  // ==================== 总渲染 ====================
  const appEl = document.getElementById('app');

  function render() {
    const state = engine.getState();
    const curQ = state.run ? state.run.currentQuestion : null;
    if (!overlayPage && curQ && curQ.id !== lastQuestionId) {
      lastQuestionId = curQ.id;
      make10Moved = 0;
      if (state.phase === 'playing') speak(curQ.speakText, curQ.speakLang);
    }
    if (!curQ) lastQuestionId = '';

    let body = '';
    if (overlayPage === 'gacha') body = renderGachaPage(state);
    else if (overlayPage === 'album') body = renderAlbumPage(state);
    else if (state.phase === 'ready') body = renderHomeRouter(state);
    else if (state.phase === 'playing' || state.phase === 'paused') body = renderPlaying(state);
    else if (state.phase === 'settled') body = renderSettled(state);

    if (state.phase === 'paused' && !overlayPage) body += renderPausedModal();
    if (packSession) body += renderPackOpeningStage();
    if (inspectCardId) body += renderInspectModal(state);
    if (audioModalOpen) body += renderAudioModal(state);
    if (parentModalOpen) body += renderParentModal(state);
    if (toastText) body += `<div class="toast-msg" role="status">${esc(toastText)}</div>`;

    appEl.innerHTML = body;
  }

  function fireAnswerFeedback(fb) {
    const a = engine.getState().progress.audioSettings || {};
    if (fb.correct) {
      sfxCorrect(fb.streak);
      launchConfetti(fb.comboBonus ? 42 : 20);
      if (a.praiseVoiceOn !== false) {
        const isEn = /^[A-Za-z!\s]+$/.test(fb.praise);
        speak(fb.praise, isEn ? 'en-US' : 'zh-CN');
      }
    } else {
      sfxWrong();
      if (a.praiseVoiceOn !== false) {
        const isEn = /^[A-Za-z!\s'.]+$/.test(fb.praise);
        speak(fb.praise, isEn ? 'en-US' : 'zh-CN');
      }
    }
  }

  // ==================== 事件代理 ====================
  appEl.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-change]');
    if (!sel) return;
    const type = sel.dataset.change;
    if (type === 'zh-voice') {
      engine.updateAudioSettings({ zhVoiceURI: sel.value });
      persist();
      speak('你好呀，我是羊城小状元！', 'zh-CN', true);
    } else if (type === 'en-voice') {
      engine.updateAudioSettings({ enVoiceURI: sel.value });
      persist();
      speak('Awesome! Super star!', 'en-US', true);
    }
  });

  appEl.addEventListener('mousemove', (e) => {
    const card = document.getElementById('inspect-card-stage');
    const glare = document.getElementById('inspect-glare');
    if (!card || !glare) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - y) * 14;
    const ry = (x - 0.5) * 14;
    card.style.transform = `perspective(700px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
    glare.style.background = `radial-gradient(circle at ${(x * 100).toFixed(0)}% ${(y * 100).toFixed(0)}%, rgba(255,255,255,0.45), transparent 60%)`;
  });

  appEl.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const action = t.dataset.action;

    if (action === 'close-parent-bg') { if (e.target === t) { parentModalOpen = false; render(); } return; }
    if (action === 'close-audio-bg') { if (e.target === t) { audioModalOpen = false; render(); } return; }
    if (action === 'close-inspect-bg') { if (e.target === t) { inspectCardId = null; render(); } return; }

    // 四级课程导航
    if (action === 'nav-brand') {
      sfxTap();
      clearToast();
      overlayPage = null;
      const st = engine.getState();
      if (st.phase === 'paused' && st.run) { pendingResumeSnapshot = engine.serialize(); writeSave(pendingResumeSnapshot); }
      engine.goHome();
      navStep = 'grade';
      if (!pendingResumeSnapshot) persist();
      render();
      return;
    }
    if (action === 'nav-to') { sfxTap(); clearToast(); navStep = t.dataset.step; render(); return; }
    if (action === 'pick-grade') { sfxTap(); clearToast(); engine.setGrade(Number(t.dataset.grade)); navStep = 'semester'; persist(); render(); return; }
    if (action === 'locked-grade') { sfxTap(); showToast(`「${t.dataset.label}」新教材正在火热制作中，先来一年级闯关攒盲盒吧！`); return; }
    if (action === 'jump-last') { sfxTap(); clearToast(); navStep = 'units'; render(); return; }
    if (action === 'pick-sem') { sfxTap(); clearToast(); engine.setSemester(t.dataset.sem); navStep = 'subject'; persist(); render(); return; }
    if (action === 'pick-subj') { sfxTap(); clearToast(); engine.setSubject(t.dataset.subj); navStep = 'units'; persist(); render(); return; }
    if (action === 'switch-sem') { sfxTap(); clearToast(); engine.setSemester(t.dataset.sem); persist(); render(); return; }
    if (action === 'switch-subj') { sfxTap(); clearToast(); engine.setSubject(t.dataset.subj); persist(); render(); return; }
    if (action === 'set-diff') { sfxTap(); engine.setDifficulty(t.dataset.diff); persist(); render(); return; }

    // 开局 / 答题
    if (action === 'start-mode') {
      sfxTap(); pendingResumeSnapshot = null; overlayPage = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, semester: st.progress.semester, difficulty: st.progress.difficulty });
      persist(); render(); return;
    }
    if (action === 'start-unit') {
      sfxTap(); pendingResumeSnapshot = null; overlayPage = null;
      const st = engine.getState();
      engine.startRun({ unitId: t.dataset.unit, difficulty: st.progress.difficulty });
      persist(); render(); return;
    }
    if (action === 'replay') {
      sfxTap(); pendingResumeSnapshot = null; overlayPage = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, unitId: t.dataset.unit || null, semester: st.progress.semester, difficulty: st.progress.difficulty });
      persist(); render(); return;
    }
    if (action === 'resume-saved' && pendingResumeSnapshot) {
      engine.restore(pendingResumeSnapshot); engine.resume(); pendingResumeSnapshot = null; overlayPage = null; sfxTap(); persist(); render(); return;
    }
    if (action === 'discard-saved') { pendingResumeSnapshot = null; sfxTap(); persist(); render(); return; }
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
      const res = engine.submitAnswer(t.dataset.value);
      if (res.ok) {
        fireAnswerFeedback(res.feedback);
        persist(); render();
      }
      return;
    }
    if (action === 'next') {
      sfxTap();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') { sfxFanfare(); launchConfetti(58); }
      persist(); render(); return;
    }
    if (action === 'speak') {
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (q) speak(q.speakText, q.speakLang, true);
      return;
    }
    if (action === 'pause') { engine.pause(); persist(); render(); return; }
    if (action === 'resume') { engine.resume(); persist(); render(); return; }
    if (action === 'go-home') {
      const st = engine.getState();
      if (st.phase === 'paused' && st.run) { pendingResumeSnapshot = engine.serialize(); writeSave(pendingResumeSnapshot); }
      engine.goHome(); overlayPage = null; navStep = 'grade';
      if (!pendingResumeSnapshot) persist();
      render(); return;
    }
    if (action === 'go-units') {
      sfxTap(); engine.goHome(); overlayPage = null; navStep = 'units'; persist(); render(); return;
    }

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
      if (!res.ok) {
        showToast(`闯关币还差 ${res.needed || 0} 枚，再闯一关就能抽啦！`);
        return;
      }
      sfxPackRiser();
      packSession = {
        seriesId: t.dataset.series,
        stage: 'sealed',
        result: res,
        flipped: res.results.map(() => false),
      };
      persist();
      render();
      return;
    }
    if (action === 'rip-pack' && packSession && packSession.stage === 'sealed') {
      packSession.stage = 'ripping';
      sfxFoilRip();
      render();
      window.setTimeout(() => {
        if (!packSession) return;
        packSession.stage = 'reveal';
        render();
        // 单抽自动轻微高亮，让用户点翻开（或点全部翻开）
      }, 420);
      return;
    }
    if (action === 'flip-card' && packSession && packSession.stage === 'reveal') {
      const idx = Number(t.dataset.idx);
      if (packSession.flipped[idx]) {
        inspectCardId = packSession.result.results[idx].card.id;
        render();
        return;
      }
      packSession.flipped[idx] = true;
      const r = packSession.result.results[idx];
      sfxCardFlip();
      sfxReveal(r.rarity);
      if (r.refund > 0) window.setTimeout(sfxDuplicate, 220);
      if (r.rarity === 'UR') launchConfetti(70, ['#ff6b9d', '#ffd166', '#06d6a0', '#4cc9f0', '#c084fc']);
      else if (r.rarity === 'SSR') launchConfetti(48, ['#fde047', '#f59e0b', '#fff', '#fb923c']);
      else if (r.rarity === 'SR') launchConfetti(28, ['#a855f7', '#d8b4fe', '#fff', '#60a5fa']);
      render();
      return;
    }
    if (action === 'flip-all' && packSession && packSession.stage === 'reveal') {
      let bestRank = 0;
      const rank = { R: 1, SR: 2, SSR: 3, UR: 4 };
      packSession.result.results.forEach((r, i) => {
        packSession.flipped[i] = true;
        if (rank[r.rarity] > bestRank) bestRank = rank[r.rarity];
      });
      const bestR = Object.keys(rank).find((k) => rank[k] === bestRank) || 'R';
      sfxCardFlip();
      sfxReveal(bestR);
      if (packSession.result.totalRefund > 0) window.setTimeout(sfxDuplicate, 260);
      if (bestR === 'UR') launchConfetti(72, ['#ff6b9d', '#ffd166', '#06d6a0', '#4cc9f0', '#c084fc']);
      else if (bestR === 'SSR') launchConfetti(50, ['#fde047', '#f59e0b', '#fff']);
      else if (bestR === 'SR') launchConfetti(30, ['#a855f7', '#d8b4fe', '#fff']);
      render();
      return;
    }
    if (action === 'close-pack') { sfxTap(); packSession = null; render(); return; }
    if (action === 'close-pack-to-album') { sfxTap(); packSession = null; overlayPage = 'album'; render(); return; }

    // 设置与家长面板
    if (action === 'open-audio') { sfxTap(); refreshVoices(); parentModalOpen = false; audioModalOpen = true; render(); return; }
    if (action === 'close-audio') { sfxTap(); audioModalOpen = false; render(); return; }
    if (action === 'test-zh-voice') { speak('太厉害啦！欢迎来到羊城小状元！', 'zh-CN', true); return; }
    if (action === 'test-en-voice') { speak('Hello! Super star! Awesome job!', 'en-US', true); return; }
    if (action === 'set-speed') { sfxTap(); engine.updateAudioSettings({ speed: t.dataset.speed }); persist(); render(); return; }
    if (action === 'toggle-sound') { engine.toggleSound(); syncBgm(); persist(); render(); return; }
    if (action === 'toggle-speech') { engine.toggleSpeech(); persist(); render(); return; }
    if (action === 'toggle-praise') {
      const cur = engine.getState().progress.audioSettings.praiseVoiceOn !== false;
      engine.updateAudioSettings({ praiseVoiceOn: !cur });
      persist(); render(); return;
    }
    if (action === 'toggle-bgm') {
      const cur = Boolean(engine.getState().progress.audioSettings.bgmOn);
      engine.updateAudioSettings({ bgmOn: !cur });
      syncBgm();
      persist(); render(); return;
    }
    if (action === 'open-parent') { parentModalOpen = true; render(); return; }
    if (action === 'close-parent') { parentModalOpen = false; render(); return; }
    if (action === 'reset-all') {
      if (window.confirm('确定要清空所有星星、闯关币、卡册和单元记录吗？')) {
        pendingResumeSnapshot = null;
        packSession = null;
        inspectCardId = null;
        overlayPage = null;
        navStep = 'grade';
        engine.resetProgress();
        syncBgm();
        parentModalOpen = false;
        persist();
        render();
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    const state = engine.getState();
    if (inspectCardId) { if (e.key === 'Escape') { inspectCardId = null; render(); } return; }
    if (audioModalOpen) { if (e.key === 'Escape') { audioModalOpen = false; render(); } return; }
    if (parentModalOpen) { if (e.key === 'Escape') { parentModalOpen = false; render(); } return; }
    if (state.phase === 'paused' && !overlayPage) { if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.resume(); persist(); render(); } return; }
    if (overlayPage || state.phase !== 'playing' || !state.run) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.pause(); persist(); render(); return; }
    if (e.key.toLowerCase() === 'r' && state.run.currentQuestion) { speak(state.run.currentQuestion.speakText, state.run.currentQuestion.speakLang, true); return; }
    if (state.run.awaitingNext && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') { sfxFanfare(); launchConfetti(58); }
      persist(); render(); return;
    }
    const idx = ['1', '2', '3', '4'].indexOf(e.key);
    if (idx >= 0 && !state.run.awaitingNext && state.run.currentQuestion) {
      const opt = state.run.currentQuestion.options[idx];
      if (opt) {
        const res = engine.submitAnswer(opt.value);
        if (res.ok) {
          fireAnswerFeedback(res.feedback);
          persist(); render();
        }
      }
    }
  });

  window.__GA__ = {
    id: 'yangcheng-grade1-game',
    version: '3.0.0',
    title: '羊城小状元：早茶闯关记 v3',
    getState: () => engine.getState(),
    getNav: () => ({ navStep, overlayPage, audioModalOpen, parentModalOpen, inspectCardId }),
    setNav: (step) => { overlayPage = null; navStep = step; render(); },
    setSeed: (s) => engine.reseed(s),
    startRun: (arg1, arg2) => { pendingResumeSnapshot = null; overlayPage = null; const st = engine.startRun(arg1, arg2); persist(); render(); return st; },
    submitAnswer: (v) => { const r = engine.submitAnswer(v); persist(); render(); return r; },
    nextQuestion: () => { const st = engine.nextQuestion(); persist(); render(); return st; },
    drawPack: (seriesId, count) => { const r = engine.drawPack(seriesId, count); persist(); render(); return r; },
    openGacha: () => { overlayPage = 'gacha'; render(); },
    openAlbum: () => { overlayPage = 'album'; render(); },
    openAudio: () => { audioModalOpen = true; render(); },
    pause: () => { const st = engine.pause(); persist(); render(); return st; },
    resume: () => { const st = engine.resume(); persist(); render(); return st; },
    goHome: () => { overlayPage = null; navStep = 'grade'; const st = engine.goHome(); persist(); render(); return st; },
    resetProgress: () => { pendingResumeSnapshot = null; overlayPage = null; navStep = 'grade'; const st = engine.resetProgress(); persist(); render(); return st; },
  };

  render();
})();
