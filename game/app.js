/**
 * 《羊城小状元：早茶闯关记》v2 视图与交互层
 * - 支持 上册 (1A) / 下册 (1B) / 全部 切换
 * - 支持按教材每个 Unit 独立闯关并记录星级 (0~3 ⭐)
 * - 纯离线内联 SVG + Web Audio + Web Speech
 */
(function () {
  'use strict';

  const DATA = window.GZ_GRADE1_DATA;
  const ENGINE_MOD = window.GZ_GRADE1_ENGINE;
  const STORAGE_KEY = 'yangcheng_grade1_save_v2';

  const MODE_META = {
    mix: { name: '全科早茶闯关', icon: '🐐', sub: '语数英轮流上桌，综合冲刺' },
    cn: { name: '早茶识字亭', icon: '🥟', sub: '新统编版语文（拼音·识字·古诗·课文）' },
    math: { name: '点心凑十列车', icon: '🚂', sub: '新人教版数学（方位·凑十·图形·购物街）' },
    en: { name: '珠江英语气球屋', icon: '🎈', sub: '广州《英语口语》（U1–U6 听音·方位·点单）' },
  };

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('yangcheng_grade1_save_v1');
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
    saved.version === 2 &&
    saved.activeRun &&
    Array.isArray(saved.activeRun.deck) &&
    saved.activeRun.index < saved.activeRun.deck.length
      ? saved
      : null;

  let parentModalOpen = false;
  let unitFilter = 'all'; // all | cn | math | en
  let make10Moved = 0;
  let lastQuestionId = '';

  // ==================== 音效与语音 ====================
  let audioCtx = null;
  function getAudio() {
    if (!engine.getState().progress.soundOn) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function playTone(freq, duration, type, delay, peak) {
    const ctx = getAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak || 0.12, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }
  const sfxCorrect = () => { playTone(523.25, 0.16, 'triangle', 0, 0.14); playTone(659.25, 0.18, 'triangle', 0.09, 0.14); playTone(783.99, 0.28, 'sine', 0.18, 0.16); };
  const sfxWrong = () => { playTone(300, 0.18, 'sine', 0, 0.1); playTone(255, 0.22, 'sine', 0.12, 0.09); };
  const sfxTap = () => playTone(440, 0.07, 'sine', 0, 0.06);
  const sfxFanfare = () => { playTone(523.25, 0.15, 'triangle', 0, 0.14); playTone(659.25, 0.15, 'triangle', 0.12, 0.14); playTone(783.99, 0.15, 'triangle', 0.24, 0.14); playTone(1046.5, 0.42, 'sine', 0.36, 0.16); };

  function speak(text, lang) {
    if (!text || !engine.getState().progress.speechOn) return;
    if (typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || 'zh-CN';
      u.rate = lang === 'en-US' ? 0.85 : 0.92;
      u.pitch = 1.05;
      window.speechSynthesis.speak(u);
    } catch (_e) {}
  }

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

  function launchConfetti(count) {
    if (!confettiCtx) return;
    const colors = ['#e5534b', '#f5a623', '#1e9e75', '#2c7be5', '#ec6fa9', '#ffe066'];
    const cx = window.innerWidth / 2;
    const cy = Math.min(260, window.innerHeight * 0.35);
    for (let i = 0; i < (count || 24); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 3 + Math.random() * 6;
      particles.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3.5, size: 6 + Math.random() * 6, color: colors[i % colors.length], rot: Math.random() * 360, vr: (Math.random() - 0.5) * 12, life: 55 + Math.random() * 20 });
    }
    if (!animId) tickConfetti();
  }
  function tickConfetti() {
    if (!confettiCtx) return;
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.18; p.rot += p.vr; p.life -= 1;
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

  // ==================== SVG 插画 ====================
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
    // 明确区分 in / on / under / behind，纯图形不写英文单词防剧透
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
    // behind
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

  function persist() {
    writeSave(engine.serialize());
  }

  function starsText(n) {
    let s = '';
    for (let i = 0; i < 3; i++) s += i < n ? '⭐' : '☆';
    return s;
  }

  // ==================== 界面渲染 ====================
  const appEl = document.getElementById('app');

  function renderTopBar(state) {
    const p = state.progress;
    const streak = state.run ? state.run.streak : 0;
    return `
      <header class="topbar">
        <div class="topbar-brand"><span>🌺</span><span>羊城小状元</span></div>
        <div class="topbar-stats">
          <span class="pill">⭐ ${p.totalStars}</span>
          ${streak >= 2 ? `<span class="pill streak">🔥 ${streak} 连对</span>` : ''}
          <button class="icon-btn" data-action="toggle-speech">${p.speechOn ? '🔊' : '🔇'}</button>
          <button class="icon-btn" data-action="open-parent">👨‍👩‍👧 家长</button>
          ${state.phase === 'playing' ? `<button class="icon-btn" data-action="pause">⏸ 暂停</button>` : ''}
        </div>
      </header>
    `;
  }

  function renderHome(state) {
    const p = state.progress;
    const sem = p.semester || '1A';
    const diff = p.difficulty;
    const semLabel = sem === '1A' ? '一年级上册' : sem === '1B' ? '一年级下册' : '上下册全部';

    const resumeHtml = pendingResumeSnapshot
      ? `<div class="resume-banner">
          <div>
            <strong>还有一局「${pendingResumeSnapshot.activeRun.unitId ? esc((unitById(pendingResumeSnapshot.activeRun.unitId) || {}).title || '') : MODE_META[pendingResumeSnapshot.activeRun.mode].name}」没做完</strong>
            <div style="font-size:12px;color:#8a5600;">第 ${pendingResumeSnapshot.activeRun.index + 1} / ${pendingResumeSnapshot.activeRun.deck.length} 题</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-primary" style="min-height:42px;padding:8px 16px;font-size:14px;" data-action="resume-saved">继续闯关</button>
            <button class="btn-secondary" style="min-height:42px;padding:8px 12px;font-size:13px;" data-action="discard-saved">重开</button>
          </div>
        </div>`
      : '';

    const diffButtons = Object.entries(DATA.BALANCE.difficulties)
      .map(([key, cfg]) => `
        <button class="diff-btn ${diff === key ? 'active' : ''}" data-action="set-diff" data-diff="${key}">
          <span class="diff-name">${esc(cfg.label)}</span>
          <span class="diff-desc">${cfg.roundLength} 题</span>
        </button>`)
      .join('');

    const modeCards = ['mix', 'cn', 'math', 'en']
      .map((m) => {
        const meta = MODE_META[m];
        return `
          <button class="mode-card ${m}" data-action="start-mode" data-mode="${m}">
            <div class="mode-head"><span>${meta.icon}</span><span style="font-size:13px;">${esc(semLabel)} ➜</span></div>
            <div class="mode-title">${esc(meta.name)}</div>
            <div class="mode-sub">${esc(meta.sub)}</div>
          </button>`;
      })
      .join('');

    // 单元地图
    const filteredUnits = DATA.UNITS.filter((u) => {
      const okSem = sem === 'all' ? true : u.semester === sem;
      const okSubj = unitFilter === 'all' ? true : u.subject === unitFilter;
      return okSem && okSubj;
    });

    const unitCardsHtml = filteredUnits
      .map((u) => {
        const st = p.unitStats && p.unitStats[u.id];
        const stars = st ? st.stars : 0;
        const semBadge = u.semester === '1A' ? '上' : '下';
        return `
          <button class="unit-card ${u.subject}" data-action="start-unit" data-unit="${u.id}">
            <div class="unit-top">
              <span class="unit-code">${semBadge}册 · ${esc(u.code)}</span>
              <span class="unit-stars">${starsText(stars)}</span>
            </div>
            <div class="unit-title"><span>${u.icon}</span><span>${esc(u.title)}</span></div>
            <div class="unit-desc">${esc(u.desc)}</div>
          </button>`;
      })
      .join('');

    const badgesHtml = DATA.BALANCE.badges
      .map((b) => `<div class="badge-item ${p.badges.includes(b.id) ? 'unlocked' : 'locked'}" title="${esc(b.desc)}"><span class="badge-icon">${b.icon}</span><span class="badge-name">${esc(b.name)}</span></div>`)
      .join('');

    return `
      ${renderTopBar(state)}
      <section class="hero">
        ${svgMascot()}
        <div class="hero-copy">
          <h1>早茶闯关记 v2</h1>
          <p>按 2024–2026 广州一年级新教材逐单元闯关，集齐 12 枚徽章！</p>
          <div class="curriculum-tags">
            <span class="tag-chip">📕 新统编版语文</span>
            <span class="tag-chip">📗 新人教版数学</span>
            <span class="tag-chip">📘 广州版英语口语</span>
          </div>
        </div>
      </section>
      ${resumeHtml}
      <div class="semester-tabs">
        <button class="sem-btn ${sem === '1A' ? 'active' : ''}" data-action="set-sem" data-sem="1A">📘 一年级上册</button>
        <button class="sem-btn ${sem === '1B' ? 'active' : ''}" data-action="set-sem" data-sem="1B">📙 一年级下册</button>
        <button class="sem-btn ${sem === 'all' ? 'active' : ''}" data-action="set-sem" data-sem="all">🌟 上下册全部</button>
      </div>
      <div class="diff-row">${diffButtons}</div>
      <div class="section-label">随机综合闯关（${esc(semLabel)}）</div>
      <div class="mode-grid">${modeCards}</div>
      <div class="section-label" style="margin-top:16px;">🗺️ 按教材单元逐关挑战（${filteredUnits.length} 个单元）</div>
      <div class="subj-tabs">
        <button class="subj-tab ${unitFilter === 'all' ? 'active' : ''}" data-action="filter-unit" data-subj="all">全部学科</button>
        <button class="subj-tab ${unitFilter === 'cn' ? 'active' : ''}" data-action="filter-unit" data-subj="cn">🥟 语文</button>
        <button class="subj-tab ${unitFilter === 'math' ? 'active' : ''}" data-action="filter-unit" data-subj="math">🚂 数学</button>
        <button class="subj-tab ${unitFilter === 'en' ? 'active' : ''}" data-action="filter-unit" data-subj="en">🎈 英语</button>
      </div>
      <div class="unit-grid">${unitCardsHtml}</div>
      <section class="mini-badges">
        <div class="section-label" style="margin:0 0 10px;">🏅 我的羊城小徽章（${p.badges.length} / ${DATA.BALANCE.badges.length}）</div>
        <div class="badge-grid">${badgesHtml}</div>
      </section>
    `;
  }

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
      for (let i = 0; i < v.a; i++) {
        dots += `<span class="tap-dot ${i >= v.a - v.b ? 'dim' : ''}" style="cursor:default;">🥟</span>`;
      }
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
        <span style="font-size:22px;font-weight:900;">← 付款</span>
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

  function renderPlaying(state) {
    const r = state.run;
    const q = r.currentQuestion;
    if (!q) return renderHome(state);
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
            <span>${esc(headerLabel)} · ${r.index + 1}/${r.total}</span>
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

  function renderSettled(state) {
    const r = state.run;
    const s = r.summary;
    const unitStars = s.accuracy >= 100 ? 3 : s.accuracy >= 80 ? 2 : s.accuracy >= 60 ? 1 : 0;
    const historyHtml = state.progress.history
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
        <div style="font-size:14px;color:var(--gz-sub);font-weight:600;">端上了 ${s.dimsumCount} 笼早茶点心！</div>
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
          <button class="btn-secondary" data-action="go-home">回单元地图 🏠</button>
        </div>
      </section>
    `;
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
      <h2>👨‍👩‍👧 家长小看板（v2 新教材版）</h2>
      <div class="parent-stat-row"><span>今日答题</span><span>${p.today.correct} / ${p.today.answered} 题</span></div>
      <div class="parent-stat-row"><span>累计总星星</span><span>⭐ ${p.totalStars}（最高连对 ${p.bestStreak}）</span></div>
      <div class="parent-stat-row"><span>已点亮单元</span><span>${doneUnits} / ${DATA.UNITS.length} 单元</span></div>
      <div class="parent-stat-row"><span>语文（新统编版）</span><span>${rate('cn')}</span></div>
      <div class="parent-stat-row"><span>数学（新人教版）</span><span>${rate('math')}</span></div>
      <div class="parent-stat-row"><span>英语（广州口语）</span><span>${rate('en')}</span></div>
      <div class="section-label" style="margin:12px 0 4px;">需要多鼓励的小知识点</div>
      <div style="margin-bottom:12px;">${weakHtml}</div>
      <div style="font-size:12px;color:var(--gz-sub);margin-bottom:12px;">注：英语下册 U1–U2 公开目录暂未核实到原文，若孩子手头有课本拍目录即可补齐。</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <button class="icon-btn" data-action="toggle-sound">${p.soundOn ? '🔔 音效：开' : '🔕 音效：关'}</button>
        <button class="icon-btn" data-action="toggle-speech">${p.speechOn ? '🔊 朗读：开' : '🔇 朗读：关'}</button>
      </div>
      <div class="btn-row" style="justify-content:space-between;">
        <button class="btn-secondary" style="color:#b93822;border-color:#f0b5ab;" data-action="reset-all">清空全部进度</button>
        <button class="btn-primary" style="min-height:44px;padding:8px 20px;font-size:15px;" data-action="close-parent">关闭</button>
      </div>
    </div></div>`;
  }

  function render() {
    const state = engine.getState();
    const curQ = state.run ? state.run.currentQuestion : null;
    if (curQ && curQ.id !== lastQuestionId) {
      lastQuestionId = curQ.id;
      make10Moved = 0;
      if (state.phase === 'playing') speak(curQ.speakText, curQ.speakLang);
    }
    if (!curQ) lastQuestionId = '';

    let body = '';
    if (state.phase === 'ready') body = renderHome(state);
    else if (state.phase === 'playing' || state.phase === 'paused') body = renderPlaying(state);
    else if (state.phase === 'settled') body = renderSettled(state);
    if (state.phase === 'paused') body += renderPausedModal();
    if (parentModalOpen) body += renderParentModal(state);
    appEl.innerHTML = body;
  }

  // ==================== 事件代理 ====================
  appEl.addEventListener('click', (e) => {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const action = t.dataset.action;

    if (action === 'close-parent-bg') {
      if (e.target === t) { parentModalOpen = false; render(); }
      return;
    }
    if (action === 'set-sem') { sfxTap(); engine.setSemester(t.dataset.sem); persist(); render(); return; }
    if (action === 'filter-unit') { sfxTap(); unitFilter = t.dataset.subj; render(); return; }
    if (action === 'set-diff') { sfxTap(); engine.setDifficulty(t.dataset.diff); persist(); render(); return; }
    if (action === 'start-mode') {
      sfxTap(); pendingResumeSnapshot = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, semester: st.progress.semester, difficulty: st.progress.difficulty });
      persist(); render(); return;
    }
    if (action === 'start-unit') {
      sfxTap(); pendingResumeSnapshot = null;
      const st = engine.getState();
      engine.startRun({ unitId: t.dataset.unit, difficulty: st.progress.difficulty });
      persist(); render(); return;
    }
    if (action === 'replay') {
      sfxTap(); pendingResumeSnapshot = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, unitId: t.dataset.unit || null, semester: st.progress.semester, difficulty: st.progress.difficulty });
      persist(); render(); return;
    }
    if (action === 'resume-saved' && pendingResumeSnapshot) {
      engine.restore(pendingResumeSnapshot); engine.resume(); pendingResumeSnapshot = null; sfxTap(); persist(); render(); return;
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
        if (res.feedback.correct) { sfxCorrect(); launchConfetti(res.feedback.comboBonus ? 40 : 20); }
        else sfxWrong();
        persist(); render();
      }
      return;
    }
    if (action === 'next') {
      sfxTap();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') { sfxFanfare(); launchConfetti(54); }
      persist(); render(); return;
    }
    if (action === 'speak') {
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (q) speak(q.speakText, q.speakLang);
      return;
    }
    if (action === 'pause') { engine.pause(); persist(); render(); return; }
    if (action === 'resume') { engine.resume(); persist(); render(); return; }
    if (action === 'go-home') {
      const st = engine.getState();
      if (st.phase === 'paused' && st.run) { pendingResumeSnapshot = engine.serialize(); writeSave(pendingResumeSnapshot); }
      engine.goHome();
      if (!pendingResumeSnapshot) persist();
      render(); return;
    }
    if (action === 'open-parent') { parentModalOpen = true; render(); return; }
    if (action === 'close-parent') { parentModalOpen = false; render(); return; }
    if (action === 'toggle-sound') { engine.toggleSound(); persist(); render(); return; }
    if (action === 'toggle-speech') { engine.toggleSpeech(); persist(); render(); return; }
    if (action === 'reset-all') {
      if (window.confirm('确定要清空所有星星、徽章和单元记录吗？')) {
        pendingResumeSnapshot = null; engine.resetProgress(); parentModalOpen = false; persist(); render();
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    const state = engine.getState();
    if (parentModalOpen) { if (e.key === 'Escape') { parentModalOpen = false; render(); } return; }
    if (state.phase === 'paused') { if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.resume(); persist(); render(); } return; }
    if (state.phase !== 'playing' || !state.run) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.pause(); persist(); render(); return; }
    if (e.key.toLowerCase() === 'r' && state.run.currentQuestion) { speak(state.run.currentQuestion.speakText, state.run.currentQuestion.speakLang); return; }
    if (state.run.awaitingNext && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') { sfxFanfare(); launchConfetti(54); }
      persist(); render(); return;
    }
    const idx = ['1', '2', '3', '4'].indexOf(e.key);
    if (idx >= 0 && !state.run.awaitingNext && state.run.currentQuestion) {
      const opt = state.run.currentQuestion.options[idx];
      if (opt) {
        const res = engine.submitAnswer(opt.value);
        if (res.ok) {
          if (res.feedback.correct) { sfxCorrect(); launchConfetti(20); }
          else sfxWrong();
          persist(); render();
        }
      }
    }
  });

  window.__GA__ = {
    id: 'yangcheng-grade1-game',
    version: '2.0.0',
    title: '羊城小状元：早茶闯关记 v2',
    getState: () => engine.getState(),
    setSeed: (s) => engine.reseed(s),
    startRun: (arg1, arg2) => { pendingResumeSnapshot = null; const st = engine.startRun(arg1, arg2); persist(); render(); return st; },
    submitAnswer: (v) => { const r = engine.submitAnswer(v); persist(); render(); return r; },
    nextQuestion: () => { const st = engine.nextQuestion(); persist(); render(); return st; },
    pause: () => { const st = engine.pause(); persist(); render(); return st; },
    resume: () => { const st = engine.resume(); persist(); render(); return st; },
    goHome: () => { const st = engine.goHome(); persist(); render(); return st; },
    resetProgress: () => { pendingResumeSnapshot = null; const st = engine.resetProgress(); persist(); render(); return st; },
  };

  render();
})();
