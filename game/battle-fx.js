/**
 * 《羊城超能特训营 · 知识大乱斗》v5 四大炫酷多宇宙 Canvas 2D 战斗引擎
 * 100% 原创程序化矢量/光影艺术，零版权素材、零血腥暴力、离线 60fps 流畅运行：
 * - titan : 灭霸终局·紫晶战场（苍穹光刃战士 vs 紫晶霸主·灭建国，六色宝石轨道拳套）
 * - delta : 战术先锋·三角洲撤离（暗影特战先锋 vs 重装机甲卫兵，雷达扫描/破甲弹/暴击准星/金色空投）
 * - eggy  : 潮流派对·蛋仔竞速夜赛（霓虹超跑蛋仔 vs 重锤合金霸王机，透视赛道/涡轮环/彩虹冲击波/终点格子旗）
 * - pvz   : 草坪防线·植物保卫战（量子机甲豌豆 vs 铁桶机甲僵尸，战术草坪/冰霜豌豆/阳光核芯/黄金阳光雨）
 * 支持动态 setTheme(id) 与 trigger('idle'|'charge'|'attack'|'clash'|'ultimate'|'shield'|'victory', payload)
 */
(function (root) {
  'use strict';

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  const THEME_CONFIGS = {
    titan: {
      heroName: '苍穹光刃战士',
      bossName: '紫晶霸主·灭建国',
      accent: '#a855f7',
      accent2: '#38bdf8',
      heroBar: ['#0ea5e9', '#34d399'],
      bossBar: ['#f43f5e', '#a855f7'],
      calloutColor: '#fef08a',
      calloutGlow: '#7c3aed',
      defaultCallouts: {
        attack: '音速光刃斩!',
        clash: '双束对波!',
        ultimate: '响指被挡! 终极裂空!',
        shield: '六角护盾硬接!',
        victory: '灭建国已破防!',
      },
    },
    delta: {
      heroName: '暗影特战先锋',
      bossName: '重装机甲卫兵',
      accent: '#10b981',
      accent2: '#f59e0b',
      heroBar: ['#10b981', '#22d3ee'],
      bossBar: ['#f59e0b', '#ef4444'],
      calloutColor: '#fde68a',
      calloutGlow: '#10b981',
      defaultCallouts: {
        attack: '破甲命中!',
        clash: '暴击连射!',
        ultimate: '空投锁定! 全线突破!',
        shield: '战术护盾格挡!',
        victory: '撤离成功! 领取空投!',
      },
    },
    eggy: {
      heroName: '霓虹超跑蛋仔',
      bossName: '重锤合金霸王机',
      accent: '#f472b6',
      accent2: '#fde047',
      heroBar: ['#f472b6', '#fde047'],
      bossBar: ['#fb923c', '#8b5cf6'],
      calloutColor: '#fef08a',
      calloutGlow: '#ec4899',
      defaultCallouts: {
        attack: '涡轮撞击!',
        clash: '彩虹暴走连撞!',
        ultimate: '超燃冲线! 弹飞霸王机!',
        shield: '弹力泡泡护盾!',
        victory: '冠军冲线! MVP!',
      },
    },
    pvz: {
      heroName: '量子机甲豌豆',
      bossName: '铁桶机甲僵尸',
      accent: '#22c55e',
      accent2: '#facc15',
      heroBar: ['#22c55e', '#a3e635'],
      bossBar: ['#facc15', '#f97316'],
      calloutColor: '#d9f99d',
      calloutGlow: '#16a34a',
      defaultCallouts: {
        attack: '等离子豌豆连发!',
        clash: '极寒冰晶碎裂!',
        ultimate: '巨型阳光豌豆激光!',
        shield: '合金坚果硬扛!',
        victory: '防线守住! 阳光雨!',
      },
    },
  };

  function createBattleFX(canvas, options) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const opts = Object.assign({ theme: 'titan' }, options || {});
    let theme = THEME_CONFIGS[opts.theme] ? opts.theme : 'titan';
    let heroName = opts.heroName || THEME_CONFIGS[theme].heroName;
    let bossName = opts.titanName || opts.bossName || THEME_CONFIGS[theme].bossName;

    let width = 640;
    let height = 186;
    let dpr = 1;
    let rafId = null;
    let destroyed = false;
    let lastTs = 0;
    let clock = 0;

    let mode = 'idle'; // idle | charge | attack | clash | ultimate | shield | victory
    let modeTime = 0;
    let modeDur = 1.6;
    let shake = 0;
    let flashAlpha = 0;
    let flashColor = '#ffffff';
    let heroHp = 100;
    let bossHp = 100;
    let bossHpDisplay = 100;
    let heroHpDisplay = 100;
    let hitFlashBoss = 0;
    let hitFlashHero = 0;
    let lastCallout = '';
    let calloutAlpha = 0;
    let crateDropY = -60;

    // Shared ambient entities
    const stars = Array.from({ length: 56 }, (_, i) => ({
      x: ((i * 73.1) % 100) / 100,
      y: ((i * 41.7) % 82) / 100,
      r: 0.7 + ((i * 19) % 14) / 10,
      sp: 0.008 + ((i * 29) % 18) / 1000,
      tw: i * 1.13,
      hue: i % 5 === 0 ? '#7dd3fc' : i % 7 === 0 ? '#fde68a' : i % 11 === 0 ? '#d8b4fe' : '#e2e8f0',
    }));

    const embers = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.03,
      vy: -0.04 - Math.random() * 0.07,
      r: 1.3 + Math.random() * 2.2,
      color: i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#fbbf24' : '#c084fc',
    }));

    let particles = [];
    let shockwaves = [];
    let shards = [];
    let projectiles = [];
    let sunOrbs = [];

    function resize() {
      if (destroyed) return;
      const rect = canvas.getBoundingClientRect();
      width = Math.max(280, Math.round(rect.width || 640));
      height = Math.max(146, Math.round(rect.height || 186));
      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    function setTheme(nextTheme, names) {
      if (!THEME_CONFIGS[nextTheme]) return theme;
      theme = nextTheme;
      const cfg = THEME_CONFIGS[theme];
      heroName = (names && names.heroName) || cfg.heroName;
      bossName = (names && names.bossName) || cfg.bossName;
      // Subtle theme-switch burst so it feels super responsive!
      spawnShockwave(width * 0.5, height * 0.54, cfg.accent, width * 0.45, 0.52);
      spawnSparks(width * 0.5, height * 0.54, 18, [cfg.accent, cfg.accent2, '#ffffff'], 60, 200);
      return theme;
    }

    function spawnSparks(cx, cy, count, palette, speedMin, speedMax) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speedMin + Math.random() * (speedMax - speedMin);
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 24,
          life: 0.42 + Math.random() * 0.55,
          maxLife: 1,
          size: 1.8 + Math.random() * 3.6,
          color: palette[i % palette.length],
          drag: 0.94,
          grav: 130,
        });
      }
      if (particles.length > 260) particles = particles.slice(-260);
    }

    function spawnShards(cx, cy, count, colorA, colorB, rectStyle) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 95 + Math.random() * 240;
        shards.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 70,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 12,
          w: 7 + Math.random() * 11,
          h: 4 + Math.random() * 7,
          life: 0.65 + Math.random() * 0.55,
          maxLife: 1.2,
          color: i % 2 === 0 ? colorA : colorB,
          rectStyle: Boolean(rectStyle),
        });
      }
      if (shards.length > 70) shards = shards.slice(-70);
    }

    function spawnShockwave(cx, cy, color, maxR, duration) {
      shockwaves.push({ x: cx, y: cy, color, r: 8, maxR, t: 0, dur: duration || 0.55 });
    }

    function spawnProjectile(x, y, vx, vy, r, color, glow, kind) {
      projectiles.push({ x, y, vx, vy, r, color, glow, kind: kind || 'orb', life: 1.2 });
      if (projectiles.length > 40) projectiles = projectiles.slice(-40);
    }

    function spawnSunShower(count) {
      for (let i = 0; i < count; i++) {
        sunOrbs.push({
          x: Math.random() * width,
          y: -15 - Math.random() * 90,
          vy: 42 + Math.random() * 55,
          r: 7 + Math.random() * 7,
          phase: Math.random() * Math.PI * 2,
        });
      }
      if (sunOrbs.length > 28) sunOrbs = sunOrbs.slice(-28);
    }

    function trigger(nextMode, payload) {
      const p = payload || {};
      const cfg = THEME_CONFIGS[theme];
      mode = nextMode || 'idle';
      modeTime = 0;
      if (typeof p.titanHp === 'number') bossHp = clamp(p.titanHp, 0, 100);
      if (typeof p.bossHp === 'number') bossHp = clamp(p.bossHp, 0, 100);
      if (typeof p.heroHp === 'number') heroHp = clamp(p.heroHp, 0, 100);
      if (p.callout) {
        lastCallout = p.callout;
        calloutAlpha = 1.45;
      } else if (cfg.defaultCallouts[mode]) {
        lastCallout = cfg.defaultCallouts[mode];
        calloutAlpha = 1.45;
      }

      const bx = width * 0.77;
      const hx = width * 0.23;
      const midX = width * 0.5;
      const cy = height * 0.55;

      if (mode === 'charge') {
        modeDur = 1.1;
        spawnShockwave(hx, cy, cfg.accent2, Math.min(width, height) * 0.55, 0.7);
      } else if (mode === 'attack') {
        modeDur = 1.25;
        shake = 7;
        flashAlpha = 0.24;
        flashColor = cfg.accent2;
        hitFlashBoss = 1;
        if (theme === 'delta') {
          for (let i = 0; i < 4; i++) spawnProjectile(hx + 34 + i * 18, cy - 6 + (i % 2) * 5, 560, 0, 4, '#fde047', '#f59e0b', 'tracer');
          spawnShards(bx - 10, cy, 8, '#f59e0b', '#94a3b8', true);
          spawnSparks(bx, cy, 30, ['#fde047', '#10b981', '#ffffff'], 90, 290);
        } else if (theme === 'pvz') {
          for (let i = 0; i < 3; i++) spawnProjectile(hx + 30 + i * 24, cy - 10, 430, 0, 8, '#86efac', '#22c55e', 'pea');
          spawnSparks(bx, cy, 28, ['#4ade80', '#bef264', '#facc15', '#ffffff'], 80, 260);
        } else if (theme === 'eggy') {
          spawnSparks(midX + 30, cy, 36, ['#f472b6', '#fde047', '#38bdf8', '#a855f7', '#ffffff'], 90, 310);
          spawnShockwave(midX + 30, cy, '#f472b6', height * 0.9, 0.55);
          spawnShockwave(midX + 30, cy, '#fde047', height * 0.68, 0.44);
        } else {
          spawnSparks(bx, cy, 34, ['#38bdf8', '#fde047', '#ffffff', '#7dd3fc'], 80, 290);
          spawnShockwave(bx, cy, '#38bdf8', height * 0.85, 0.48);
        }
      } else if (mode === 'clash') {
        modeDur = 1.65;
        shake = 11;
        flashAlpha = 0.34;
        flashColor = cfg.accent2;
        hitFlashBoss = 1;
        if (theme === 'delta') {
          for (let i = 0; i < 7; i++) spawnProjectile(hx + 28 + i * 16, cy - 10 + (i % 3) * 6, 620, 0, 5, '#fef08a', '#10b981', 'tracer');
          spawnShards(bx, cy, 14, '#fbbf24', '#64748b', true);
          spawnSparks(bx, cy, 48, ['#10b981', '#fde047', '#fb923c', '#ffffff'], 100, 340);
        } else if (theme === 'pvz') {
          for (let i = 0; i < 4; i++) spawnProjectile(hx + 30 + i * 26, cy - 10 + (i % 2) * 8, 460, 0, 9, i % 2 === 0 ? '#7dd3fc' : '#86efac', i % 2 === 0 ? '#0ea5e9' : '#22c55e', 'pea');
          spawnShards(bx, cy, 16, '#bae6fd', '#38bdf8', false);
          spawnSparks(bx, cy, 46, ['#7dd3fc', '#e0f2fe', '#4ade80', '#ffffff'], 90, 320);
        } else if (theme === 'eggy') {
          ['#f472b6', '#fde047', '#38bdf8', '#34d399'].forEach((col, i) => {
            spawnShockwave(midX + 20, cy, col, height * (0.55 + i * 0.2), 0.45 + i * 0.08);
          });
          spawnSparks(midX + 20, cy, 56, ['#f472b6', '#fde047', '#38bdf8', '#c084fc', '#ffffff'], 100, 340);
        } else {
          spawnSparks(midX, cy, 56, ['#38bdf8', '#fde047', '#c084fc', '#ffffff'], 90, 340);
          spawnShockwave(midX, cy, '#fde047', height * 1.1, 0.62);
          spawnShockwave(midX, cy, '#c084fc', height * 0.85, 0.5);
          spawnShards(bx, cy, 12, '#c084fc', '#fde047', false);
        }
      } else if (mode === 'ultimate') {
        modeDur = 2.05;
        shake = 15;
        flashAlpha = 0.48;
        flashColor = '#fef08a';
        hitFlashBoss = 1;
        spawnSparks(bx, cy, 82, [cfg.accent, cfg.accent2, '#ffffff', '#fde047'], 110, 420);
        spawnShards(bx, cy, 24, cfg.accent, cfg.accent2, theme === 'delta');
        spawnShockwave(bx, cy, cfg.accent2, width * 0.72, 0.72);
        spawnShockwave(midX, cy, cfg.accent, width * 0.56, 0.62);
        if (theme === 'pvz') spawnSunShower(10);
      } else if (mode === 'shield') {
        modeDur = 1.25;
        shake = 5;
        flashAlpha = 0.18;
        flashColor = cfg.accent;
        hitFlashHero = 0.85;
        spawnSparks(hx + 34, cy, 28, [cfg.accent2, cfg.accent, '#e0f2fe'], 60, 210);
        spawnShockwave(hx + 34, cy, cfg.accent2, height * 0.52, 0.45);
      } else if (mode === 'victory') {
        modeDur = 999;
        shake = 10;
        flashAlpha = 0.42;
        flashColor = '#fde047';
        crateDropY = -50;
        spawnSparks(width * 0.5, cy, 90, [cfg.accent, cfg.accent2, '#fde047', '#ffffff'], 90, 380);
        spawnShards(bx, cy, 22, cfg.accent, cfg.accent2, theme === 'delta');
        spawnShockwave(width * 0.5, cy, '#fde047', width * 0.8, 0.85);
        if (theme === 'pvz') spawnSunShower(20);
      } else {
        modeDur = 999;
      }
    }

    // ==================== 1. TITAN BACKDROP & ACTORS ====================
    function drawTitanBackdrop(dt) {
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, '#050b1d');
      g.addColorStop(0.45, '#0c1636');
      g.addColorStop(0.76, '#1c1040');
      g.addColorStop(1, '#090b1a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      const leftNeb = ctx.createRadialGradient(width * 0.2, height * 0.42, 8, width * 0.2, height * 0.42, width * 0.36);
      leftNeb.addColorStop(0, 'rgba(14, 165, 233, 0.3)');
      leftNeb.addColorStop(1, 'rgba(5, 11, 29, 0)');
      ctx.fillStyle = leftNeb;
      ctx.fillRect(0, 0, width, height);

      const rightNeb = ctx.createRadialGradient(width * 0.8, height * 0.38, 10, width * 0.8, height * 0.38, width * 0.38);
      rightNeb.addColorStop(0, 'rgba(168, 85, 247, 0.36)');
      rightNeb.addColorStop(1, 'rgba(9, 11, 26, 0)');
      ctx.fillStyle = rightNeb;
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        s.x -= s.sp * dt * (mode === 'ultimate' ? 6 : mode === 'clash' ? 2.8 : 0.7);
        if (s.x < 0) s.x += 1;
        ctx.fillStyle = s.hue;
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(clock * 2.4 + s.tw);
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const floorY = height * 0.76;
      const horizonGlow = ctx.createLinearGradient(0, floorY, 0, height);
      horizonGlow.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
      horizonGlow.addColorStop(1, 'rgba(2, 6, 23, 0.88)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, floorY, width, height - floorY);

      ctx.save();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(width, floorY); ctx.stroke();
      for (let i = 1; i <= 3; i++) {
        const yy = floorY + Math.pow(i / 3, 1.5) * (height - floorY);
        ctx.globalAlpha = 0.14 + i * 0.05;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(width, yy); ctx.stroke();
      }
      const vpX = width * 0.5;
      ctx.globalAlpha = 0.18;
      for (let k = -6; k <= 6; k++) {
        ctx.beginPath(); ctx.moveTo(vpX + k * 28, floorY); ctx.lineTo(vpX + k * 110, height); ctx.stroke();
      }
      ctx.restore();

      for (const e of embers) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.y < 0) { e.y = 1; e.x = Math.random(); }
        if (e.x < 0) e.x = 1;
        if (e.x > 1) e.x = 0;
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.arc(e.x * width, e.y * height, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawTitanHero(x, y, scale) {
      const bob = Math.sin(clock * 3.1) * 4;
      const lunge = mode === 'attack' ? Math.sin(clamp(modeTime / 0.55, 0, 1) * Math.PI) * 32
        : mode === 'ultimate' ? Math.sin(clamp(modeTime / 0.75, 0, 1) * Math.PI) * 48
        : mode === 'clash' ? 14 : mode === 'shield' ? -10 : 0;

      ctx.save();
      ctx.translate(x + lunge, y + bob);
      ctx.scale(scale, scale);

      ctx.fillStyle = mode === 'ultimate' ? 'rgba(253,224,71,0.34)' : 'rgba(56,189,248,0.28)';
      ctx.beginPath(); ctx.ellipse(0, 56, 38, 9, 0, 0, Math.PI * 2); ctx.fill();

      const wave = Math.sin(clock * 6.5) * 9;
      const capeGrad = ctx.createLinearGradient(-10, -28, -74, 48);
      capeGrad.addColorStop(0, '#dc2626');
      capeGrad.addColorStop(0.55, '#991b1b');
      capeGrad.addColorStop(1, 'rgba(245, 158, 11, 0.25)');
      ctx.fillStyle = capeGrad;
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.quadraticCurveTo(-48, -14 + wave * 0.4, -76, 18 + wave);
      ctx.lineTo(-56, 48 + wave * 0.7);
      ctx.quadraticCurveTo(-24, 34, -8, 16);
      ctx.closePath(); ctx.fill();

      if (mode === 'charge' || mode === 'clash' || mode === 'ultimate' || mode === 'victory') {
        const auraR = 54 + Math.sin(clock * 12) * 7;
        const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, auraR);
        aura.addColorStop(0, mode === 'ultimate' || mode === 'victory' ? 'rgba(253,224,71,0.52)' : 'rgba(56,189,248,0.44)');
        aura.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(0, 2, auraR, 0, Math.PI * 2); ctx.fill();
      }

      const legGrad = ctx.createLinearGradient(-16, 18, 18, 54);
      legGrad.addColorStop(0, '#cbd5e1'); legGrad.addColorStop(1, '#334155');
      ctx.fillStyle = legGrad;
      ctx.beginPath(); ctx.moveTo(-12, 18); ctx.lineTo(-22, 52); ctx.lineTo(-10, 52); ctx.lineTo(-1, 22); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(4, 18); ctx.lineTo(18, 52); ctx.lineTo(6, 52); ctx.lineTo(-3, 22); ctx.closePath(); ctx.fill();

      const armorGrad = ctx.createLinearGradient(-20, -24, 24, 22);
      armorGrad.addColorStop(0, hitFlashHero > 0.2 ? '#e0f2fe' : '#e2e8f0');
      armorGrad.addColorStop(0.5, '#2563eb');
      armorGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = armorGrad;
      ctx.beginPath();
      ctx.moveTo(-16, -24); ctx.lineTo(18, -22); ctx.lineTo(22, -4); ctx.lineTo(12, 22); ctx.lineTo(-12, 22); ctx.lineTo(-18, -2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.6; ctx.stroke();

      ctx.fillStyle = '#1e3a8a'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-18, -18, 12, 8, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(20, -16, 12, 8, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      const coreGlow = ctx.createRadialGradient(5, -6, 1, 5, -6, 13);
      coreGlow.addColorStop(0, '#ffffff'); coreGlow.addColorStop(0.45, '#38bdf8'); coreGlow.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = coreGlow; ctx.beginPath(); ctx.arc(5, -6, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.moveTo(5, -13); ctx.lineTo(12, -6); ctx.lineTo(5, 2); ctx.lineTo(-2, -6); ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(3, -38, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e3a8a'; ctx.beginPath(); ctx.moveTo(-10, -40); ctx.lineTo(4, -54); ctx.lineTo(15, -40); ctx.closePath(); ctx.fill();
      ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12; ctx.fillStyle = '#7dd3fc';
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(16, -39); ctx.lineTo(14, -34); ctx.lineTo(1, -35); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;

      const armRot = mode === 'attack' || mode === 'ultimate' ? -0.05 : mode === 'clash' ? 0.02 : -0.35 + Math.sin(clock * 2.5) * 0.06;
      ctx.save();
      ctx.translate(18, -10);
      ctx.rotate(armRot);
      ctx.fillStyle = '#334155'; ctx.fillRect(0, -5, 22, 10);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(19, -7, 8, 14);
      ctx.shadowColor = mode === 'ultimate' ? '#fde047' : '#38bdf8'; ctx.shadowBlur = 18;
      const bladeLen = mode === 'ultimate' ? 72 : mode === 'attack' ? 54 : 38;
      const bGrad = ctx.createLinearGradient(26, 0, 26 + bladeLen, 0);
      bGrad.addColorStop(0, '#ffffff'); bGrad.addColorStop(0.35, mode === 'ultimate' ? '#fde047' : '#38bdf8'); bGrad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath(); ctx.moveTo(26, -5); ctx.lineTo(26 + bladeLen, 0); ctx.lineTo(26, 5); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      if (mode === 'shield') {
        ctx.save();
        ctx.translate(46, -4);
        ctx.globalAlpha = clamp(1 - modeTime / modeDur + 0.25, 0, 1);
        ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 20;
        ctx.strokeStyle = '#7dd3fc'; ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          const px = Math.cos(a) * 32, py = Math.sin(a) * 44;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawTitanBoss(x, y, scale) {
      const bob = Math.sin(clock * 2.1 + 1.2) * 3.5;
      const defeated = bossHp <= 0 || mode === 'victory';
      const stagger = defeated ? 24 + Math.sin(clock * 8) * 3 : hitFlashBoss > 0.1 ? hitFlashBoss * 18 : mode === 'clash' ? -8 : 0;

      ctx.save();
      ctx.translate(x + stagger, y + bob);
      ctx.scale(scale, scale);
      if (defeated) ctx.globalAlpha = 0.5;

      ctx.fillStyle = 'rgba(168,85,247,0.32)';
      ctx.beginPath(); ctx.ellipse(0, 62, 54, 11, 0, 0, Math.PI * 2); ctx.fill();

      // 6-gem orbiting infinity ring!
      if (!defeated) {
        const gemColors = ['#fbbf24', '#38bdf8', '#f43f5e', '#c084fc', '#34d399', '#fb923c'];
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(clock * 0.65);
        ctx.strokeStyle = 'rgba(192,132,252,0.48)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 / 6) * i;
          ctx.shadowColor = gemColors[i]; ctx.shadowBlur = 10;
          ctx.fillStyle = gemColors[i];
          ctx.beginPath(); ctx.arc(Math.cos(a) * 60, Math.sin(a) * 60, 4.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.restore();
      }

      // Legs
      ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-22, 16); ctx.lineTo(-30, 60); ctx.lineTo(-10, 60); ctx.lineTo(-4, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, 22); ctx.lineTo(14, 60); ctx.lineTo(34, 60); ctx.lineTo(24, 16); ctx.closePath(); ctx.fill(); ctx.stroke();

      // Heavy obsidian-violet torso
      const tGrad = ctx.createLinearGradient(-34, -36, 36, 26);
      tGrad.addColorStop(0, hitFlashBoss > 0.25 ? '#f5d0fe' : '#581c87');
      tGrad.addColorStop(0.5, '#1e1b4b');
      tGrad.addColorStop(1, '#090717');
      ctx.fillStyle = tGrad;
      ctx.beginPath(); ctx.moveTo(-36, -32); ctx.lineTo(36, -32); ctx.lineTo(30, 22); ctx.lineTo(-26, 22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.2; ctx.stroke();

      ctx.fillStyle = '#3b0764'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-46, -30); ctx.lineTo(-20, -44); ctx.lineTo(-14, -14); ctx.lineTo(-42, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(46, -30); ctx.lineTo(20, -44); ctx.lineTo(14, -14); ctx.lineTo(42, -8); ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.fillStyle = defeated ? '#475569' : '#c084fc';
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(11, -6); ctx.lineTo(0, 12); ctx.lineTo(-11, -6); ctx.closePath(); ctx.fill();

      // Helmet + glowing gold eyes
      ctx.fillStyle = '#312e81';
      ctx.beginPath(); ctx.moveTo(-16, -36); ctx.lineTo(-12, -56); ctx.lineTo(12, -56); ctx.lineTo(16, -36); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.moveTo(-14, -56); ctx.lineTo(-8, -67); ctx.lineTo(0, -58); ctx.lineTo(8, -67); ctx.lineTo(14, -56); ctx.closePath(); ctx.fill();

      if (!defeated) {
        ctx.shadowColor = '#f43f5e'; ctx.shadowBlur = 10; ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-10, -47, 7, 3.8); ctx.fillRect(2, -47, 7, 3.8);
        ctx.shadowBlur = 0;
      }

      // Cosmic Infinity Gauntlet
      ctx.save();
      ctx.translate(-34, -8);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.roundRect(-24, -11, 28, 22, 6); ctx.fill();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.8; ctx.stroke();
      if (!defeated) {
        const gcols = ['#fde047', '#38bdf8', '#f43f5e', '#c084fc'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = gcols[i];
          ctx.beginPath(); ctx.arc(-18 + i * 5.2, -2, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 14; ctx.fillStyle = '#e879f9';
        ctx.beginPath(); ctx.arc(-21, 3, mode === 'clash' ? 10 + Math.sin(clock * 22) * 2 : 5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
      ctx.restore();
    }

    // ==================== 2. DELTA EXTRACTION BACKDROP & ACTORS ====================
    function drawDeltaBackdrop(dt) {
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, '#071316');
      g.addColorStop(0.55, '#0b2220');
      g.addColorStop(1, '#101820');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      // Tactical radar sonar circle (centered)
      const rx = width * 0.5, ry = height * 0.52, rr = Math.min(width, height) * 0.48;
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.lineWidth = 1;
      for (const f of [0.4, 0.7, 1]) {
        ctx.beginPath(); ctx.arc(rx, ry, rr * f, 0, Math.PI * 2); ctx.stroke();
      }
      // Crosshair axes
      ctx.beginPath(); ctx.moveTo(rx - rr, ry); ctx.lineTo(rx + rr, ry); ctx.moveTo(rx, ry - rr); ctx.lineTo(rx, ry + rr); ctx.stroke();
      // Sweeping radar cone
      const ang = (clock * 1.15) % (Math.PI * 2);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.arc(rx, ry, rr, ang - 0.55, ang);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(ang) * rr, ry + Math.sin(ang) * rr); ctx.stroke();
      ctx.restore();

      // Distant desert-base silhouette + comms tower
      const floorY = height * 0.76;
      ctx.fillStyle = '#071412';
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(width * 0.14, floorY - 26); ctx.lineTo(width * 0.26, floorY - 14);
      ctx.lineTo(width * 0.42, floorY - 30); ctx.lineTo(width * 0.54, floorY - 12);
      ctx.lineTo(width * 0.72, floorY - 32); ctx.lineTo(width * 0.88, floorY - 18); ctx.lineTo(width, floorY - 24);
      ctx.lineTo(width, floorY); ctx.closePath(); ctx.fill();

      // Extraction flare beacon light on right-mid background
      const fx = width * 0.62;
      const pulse = 0.35 + 0.25 * Math.sin(clock * 4.5);
      const flare = ctx.createRadialGradient(fx, floorY - 4, 2, fx, floorY - 28, 62);
      flare.addColorStop(0, `rgba(16, 185, 129, ${pulse})`);
      flare.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = flare; ctx.fillRect(fx - 70, floorY - 80, 140, 82);

      // Floor tarmac grid
      ctx.fillStyle = '#0a191b';
      ctx.fillRect(0, floorY, width, height - floorY);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(width, floorY); ctx.stroke();
      const offset = (clock * 28) % 36;
      ctx.globalAlpha = 0.2;
      for (let gx = -offset; gx < width; gx += 36) {
        ctx.beginPath(); ctx.moveTo(gx, floorY); ctx.lineTo(gx - 18, height); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Floating amber tactical dust motes
      for (const e of embers) {
        e.x += (e.vx - 0.015) * dt;
        e.y += e.vy * dt * 0.6;
        if (e.y < 0) { e.y = 1; e.x = Math.random(); }
        if (e.x < 0) e.x = 1;
        ctx.fillStyle = '#34d399';
        ctx.globalAlpha = 0.24;
        ctx.beginPath(); ctx.arc(e.x * width, e.y * height, e.r * 0.85, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawDeltaHero(x, y, scale) {
      const bob = Math.sin(clock * 2.8) * 3;
      const lunge = mode === 'attack' || mode === 'clash' ? 14 : mode === 'ultimate' ? 28 : mode === 'shield' ? -8 : 0;
      ctx.save();
      ctx.translate(x + lunge, y + bob);
      ctx.scale(scale, scale);

      // Ground marker ring
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 56, 36, 8, 0, 0, Math.PI * 2); ctx.stroke();

      // Tactical boots & legs
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(-16, 18, 12, 36, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(4, 18, 12, 36, 4); ctx.fill(); ctx.stroke();

      // Olive-emerald armored vest (high-contrast rim)
      const vGrad = ctx.createLinearGradient(-20, -24, 22, 22);
      vGrad.addColorStop(0, hitFlashHero > 0.2 ? '#a7f3d0' : '#475569');
      vGrad.addColorStop(0.55, '#134e4a');
      vGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = vGrad;
      ctx.beginPath(); ctx.roundRect(-19, -24, 38, 44, 9); ctx.fill();
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.2; ctx.stroke();
      // Chest rig pouches
      ctx.fillStyle = '#3f6212';
      ctx.fillRect(-13, 0, 8, 10); ctx.fillRect(-2, 0, 8, 10); ctx.fillRect(9, 0, 7, 10);

      // Helmet + glowing emerald NVG goggles
      ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(2, -38, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#10b981'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.shadowColor = '#10b981'; ctx.shadowBlur = 12; ctx.fillStyle = '#34d399';
      ctx.beginPath(); ctx.arc(8, -38, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -38, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Crisp cyber pulse marker blaster + cyan laser sight!
      ctx.save();
      ctx.translate(10, -8);
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(0, -5, 36, 10, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(28, -7, 6, 4);
      // Laser sight beam across arena
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)'; ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(36, 0); ctx.lineTo(width * 0.45 / scale, 0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Tactical drone hovering behind shoulder
      const dy = -48 + Math.sin(clock * 4.5) * 5;
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(-28, dy, 10, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(-28, dy, 2.5, 0, Math.PI * 2); ctx.fill();

      // Energy ballistic shield on wrong answer
      if (mode === 'shield') {
        ctx.save();
        ctx.translate(46, -2);
        ctx.globalAlpha = clamp(1 - modeTime / modeDur + 0.25, 0, 1);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.24)'; ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-8, -42, 18, 84, 8); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawDeltaBoss(x, y, scale) {
      const bob = Math.sin(clock * 2 + 0.8) * 3;
      const defeated = bossHp <= 0 || mode === 'victory';
      const stagger = defeated ? 22 : hitFlashBoss > 0.1 ? hitFlashBoss * 16 : 0;
      ctx.save();
      ctx.translate(x + stagger, y + bob);
      ctx.scale(scale, scale);
      if (defeated) ctx.globalAlpha = 0.45;

      ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.beginPath(); ctx.ellipse(0, 62, 52, 10, 0, 0, Math.PI * 2); ctx.fill();

      // Heavy desert-slate mech legs
      ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(-28, 16, 18, 44, 5); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(10, 16, 18, 44, 5); ctx.fill(); ctx.stroke();

      // Armored desert-slate chassis
      const cGrad = ctx.createLinearGradient(-36, -34, 36, 22);
      cGrad.addColorStop(0, hitFlashBoss > 0.25 ? '#fef3c7' : '#64748b');
      cGrad.addColorStop(0.55, '#334155');
      cGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = cGrad;
      ctx.beginPath(); ctx.roundRect(-36, -34, 72, 56, 10); ctx.fill();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.4; ctx.stroke();

      // Hazard diagonal stripes on chest plate
      ctx.fillStyle = '#f59e0b';
      for (let i = -24; i <= 16; i += 14) {
        ctx.fillRect(i, 6, 7, 10);
      }

      // Armored visor head + warning beacon
      ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(-22, -56, 44, 24, 6); ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.8; ctx.stroke();
      if (!defeated) {
        ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 12; ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-16, -48, 32, 6);
        ctx.shadowBlur = 0;
        // Beacon light
        ctx.fillStyle = Math.sin(clock * 10) > 0 ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(0, -61, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      // Shoulder radar pod
      ctx.fillStyle = '#475569'; ctx.fillRect(28, -44, 18, 22);
      ctx.strokeStyle = '#f59e0b'; ctx.strokeRect(28, -44, 18, 22);

      // Diamond hit marker on crit/hit!
      if (hitFlashBoss > 0.15) {
        ctx.save();
        ctx.globalAlpha = clamp(hitFlashBoss, 0, 1);
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
        const m = 18;
        ctx.beginPath();
        ctx.moveTo(-m, -m); ctx.lineTo(-7, -7);
        ctx.moveTo(m, -m); ctx.lineTo(7, -7);
        ctx.moveTo(-m, m); ctx.lineTo(-7, 7);
        ctx.moveTo(m, m); ctx.lineTo(7, 7);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    function drawAirdropCrate(dt) {
      if (theme !== 'delta' || mode !== 'victory') return;
      const targetY = height * 0.56;
      crateDropY = lerp(crateDropY, targetY, clamp(dt * 3.5, 0, 1));
      const cx = width * 0.5, cy = crateDropY;
      ctx.save();
      ctx.translate(cx, cy);
      // Parachute
      if (cy < targetY - 6) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-24, -38); ctx.moveTo(14, -14); ctx.lineTo(24, -38); ctx.stroke();
        ctx.fillStyle = '#10b981';
        ctx.beginPath(); ctx.arc(0, -34, 28, Math.PI, 0); ctx.closePath(); ctx.fill();
      }
      // Golden supply crate
      ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-20, -16, 40, 32, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(-20, -3, 40, 6);
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // ==================== 3. EGGY NEON PARTY TRACK BACKDROP & ACTORS ====================
    function drawEggyBackdrop() {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, '#1e0a3c');
      g.addColorStop(0.55, '#3b0764');
      g.addColorStop(1, '#111827');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      // Stadium neon bokeh lights in upper sky
      for (let i = 0; i < 16; i++) {
        const lx = ((i * 67 + clock * 14) % (width + 40)) - 20;
        const ly = 24 + (i % 3) * 18 + Math.sin(clock * 3 + i) * 4;
        ctx.fillStyle = i % 3 === 0 ? '#f472b6' : i % 3 === 1 ? '#fde047' : '#38bdf8';
        ctx.globalAlpha = 0.28 + 0.15 * Math.sin(clock * 5 + i);
        ctx.beginPath(); ctx.arc(lx, ly, 6 + (i % 4) * 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Rushing perspective neon race track
      const floorY = height * 0.62;
      const trackGrad = ctx.createLinearGradient(0, floorY, 0, height);
      trackGrad.addColorStop(0, '#312e81');
      trackGrad.addColorStop(1, '#09071a');
      ctx.fillStyle = trackGrad;
      ctx.fillRect(0, floorY, width, height - floorY);

      // Scrolling neon speed chevrons
      const speed = mode === 'ultimate' ? 260 : mode === 'clash' || mode === 'attack' ? 180 : 95;
      const off = (clock * speed) % 64;
      ctx.save();
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 3;
      ctx.globalAlpha = 0.35;
      for (let x = -off; x < width + 64; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, floorY + 12); ctx.lineTo(x + 22, height * 0.8); ctx.lineTo(x, height - 6);
        ctx.stroke();
      }
      ctx.restore();

      // Track glowing side rails
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(width, floorY); ctx.stroke();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, height - 4); ctx.lineTo(width, height - 4); ctx.stroke();

      // Checkered finish banner flash on victory!
      if (mode === 'victory') {
        const bw = 20, cols = Math.ceil(width / bw);
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = c % 2 === 0 ? '#ffffff' : '#0f172a';
          ctx.fillRect(c * bw, floorY - 12, bw, 10);
          ctx.fillStyle = c % 2 === 1 ? '#ffffff' : '#0f172a';
          ctx.fillRect(c * bw, floorY - 2, bw, 10);
        }
      }
    }

    function drawEggyHero(x, y, scale) {
      const bounce = Math.abs(Math.sin(clock * 6.5)) * 7;
      const lunge = mode === 'attack' ? Math.sin(clamp(modeTime / 0.55, 0, 1) * Math.PI) * 145
        : mode === 'ultimate' ? Math.sin(clamp(modeTime / 0.8, 0, 1) * Math.PI) * 185
        : mode === 'clash' ? 68 : mode === 'shield' ? -14 : 0;

      ctx.save();
      ctx.translate(x + lunge, y + 6 - bounce);
      ctx.scale(scale, scale);

      // Rainbow jetpack trail behind racer!
      const trailCols = ['#f472b6', '#fde047', '#38bdf8', '#a855f7'];
      trailCols.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.78 - i * 0.1;
        ctx.beginPath();
        ctx.ellipse(-46 - i * 16, 16 + (i - 1.5) * 8, 22 + Math.sin(clock * 20 + i) * 6, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(0, 48 + bounce * 0.4, 34, 8, 0, 0, Math.PI * 2); ctx.fill();

      // Glossy 3D-shaded spherical racer body
      const bodyG = ctx.createRadialGradient(-12, -16, 4, 0, 8, 42);
      bodyG.addColorStop(0, '#fef08a');
      bodyG.addColorStop(0.5, '#fb923c');
      bodyG.addColorStop(1, '#db2777');
      ctx.fillStyle = bodyG;
      ctx.beginPath(); ctx.ellipse(0, 8, 34, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();

      // Cool neon visor shades!
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(-8, -10, 38, 16, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7dd3fc'; ctx.fillRect(0, -6, 12, 4); ctx.fillRect(16, -6, 8, 4);

      // Antenna star topper
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(-4, -46); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(-4, -48, 7, 0, Math.PI * 2); ctx.fill();

      if (mode === 'shield') {
        ctx.fillStyle = 'rgba(244,114,182,0.22)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(4, 6, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    function drawEggyBoss(x, y, scale) {
      const bob = Math.sin(clock * 4 + 1) * 4;
      const defeated = bossHp <= 0 || mode === 'victory';
      const stagger = defeated ? 30 : hitFlashBoss > 0.1 ? hitFlashBoss * 22 : 0;
      ctx.save();
      ctx.translate(x + stagger, y + 2 + bob);
      ctx.scale(scale, scale);
      if (defeated) ctx.globalAlpha = 0.48;

      ctx.fillStyle = 'rgba(244,114,182,0.3)';
      ctx.beginPath(); ctx.ellipse(0, 52, 48, 10, 0, 0, Math.PI * 2); ctx.fill();

      // Oversized chrome-gold bumper boss bot
      const bGrad = ctx.createRadialGradient(-10, -22, 6, 0, 4, 52);
      bGrad.addColorStop(0, hitFlashBoss > 0.2 ? '#ffffff' : '#fde047');
      bGrad.addColorStop(0.55, '#a855f7');
      bGrad.addColorStop(1, '#312e81');
      ctx.fillStyle = bGrad;
      ctx.beginPath(); ctx.roundRect(-40, -40, 80, 76, 26); ctx.fill();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.stroke();

      // Spinning bumper ring
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 26, 46, 12, 0, 0, Math.PI * 2); ctx.stroke();

      // Glowing pink eyes
      if (!defeated) {
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-28, -20, 48, 20, 10); ctx.fill();
        ctx.shadowColor = '#f472b6'; ctx.shadowBlur = 10; ctx.fillStyle = '#f472b6';
        ctx.beginPath(); ctx.arc(-14, -10, 5.5, 0, Math.PI * 2); ctx.arc(6, -10, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    // ==================== 4. PVZ TACTICAL BIO-LAWN BACKDROP & ACTORS ====================
    function drawPvzBackdrop() {
      // Moonlit twilight sky
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.56);
      sky.addColorStop(0, '#041f14');
      sky.addColorStop(1, '#0b3b24');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height * 0.56);

      // Hovering golden Sun Core pulsing with rotating rays in upper sky!
      const sx = width * 0.44, sy = height * 0.34 + Math.sin(clock * 2.5) * 4;
      const sGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 38);
      sGlow.addColorStop(0, '#fef08a');
      sGlow.addColorStop(0.5, 'rgba(250,204,21,0.45)');
      sGlow.addColorStop(1, 'rgba(250,204,21,0)');
      ctx.fillStyle = sGlow; ctx.beginPath(); ctx.arc(sx, sy, 38, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(clock * 0.7);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.78)';
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath(); ctx.moveTo(-3, -15); ctx.lineTo(0, -24); ctx.lineTo(3, -15); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();

      // Tactical night-grid bio-lawn
      const floorY = height * 0.56;
      const tileW = Math.max(46, Math.round(width / 10));
      const tileH = (height - floorY) / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < Math.ceil(width / tileW); c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#0f5132' : '#14532d';
          ctx.fillRect(c * tileW, floorY + r * tileH, tileW, tileH);
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(c * tileW, floorY + r * tileH, tileW, tileH);
        }
      }
      // glowing barrier line
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(width, floorY); ctx.stroke();
    }

    function drawPvzHero(x, y, scale) {
      const recoil = mode === 'attack' || mode === 'clash' ? -Math.sin(clamp(modeTime / 0.35, 0, 1) * Math.PI) * 10 : 0;
      const bob = Math.sin(clock * 3.4) * 3;
      ctx.save();
      ctx.translate(x + recoil, y + 10 + bob);
      ctx.scale(scale, scale);

      // Leaves base
      ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-16, 40, 22, 8, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(16, 40, 22, 8, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Stem
      ctx.fillStyle = '#15803d'; ctx.fillRect(-6, 4, 12, 36);

      // Sculpted glowing cyber-emerald bio-cannon head
      const hGrad = ctx.createRadialGradient(-10, -22, 6, 0, -10, 32);
      hGrad.addColorStop(0, '#dcfce7'); hGrad.addColorStop(0.55, '#22c55e'); hGrad.addColorStop(1, '#14532d');
      ctx.fillStyle = hGrad;
      ctx.beginPath(); ctx.arc(0, -12, 28, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2.6; ctx.stroke();

      // Cannon barrel
      ctx.fillStyle = '#14532d'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(14, -24, 34, 24, 8); ctx.fill(); ctx.stroke();
      ctx.shadowColor = '#a3e635'; ctx.shadowBlur = 12;
      ctx.fillStyle = '#bef264'; ctx.beginPath(); ctx.ellipse(47, -12, 6, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Eyes
      ctx.fillStyle = '#052e16';
      ctx.beginPath(); ctx.arc(4, -22, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bbf7d0'; ctx.beginPath(); ctx.arc(5, -24, 1.8, 0, Math.PI * 2); ctx.fill();

      // Alloy nut shield right in front on wrong answer!
      if (mode === 'shield') {
        ctx.save();
        ctx.translate(64, 4);
        ctx.fillStyle = '#b45309'; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-18, -32, 36, 68, 18); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(-10, -10, 20, 6);
        ctx.restore();
      }
      ctx.restore();
    }

    function drawPvzBoss(x, y, scale) {
      const bob = Math.sin(clock * 2.6) * 3;
      const defeated = bossHp <= 0 || mode === 'victory';
      const stagger = defeated ? 28 : hitFlashBoss > 0.1 ? hitFlashBoss * 18 : 0;
      ctx.save();
      ctx.translate(x + stagger, y + 6 + bob);
      ctx.scale(scale, scale);
      if (defeated) ctx.globalAlpha = 0.45;

      // Retro-sci-fi armored robo-zombie (clean, non-gory!)
      ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-18, 16, 14, 34, 4); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(4, 16, 14, 34, 4); ctx.fill(); ctx.stroke();

      // Torso jacket
      ctx.fillStyle = hitFlashBoss > 0.2 ? '#fef08a' : '#475569';
      ctx.beginPath(); ctx.roundRect(-24, -18, 48, 38, 8); ctx.fill();
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.stroke();
      // Tie
      ctx.fillStyle = '#f97316'; ctx.fillRect(-4, -14, 8, 22);

      // Head + riveted iron bucket helmet!
      ctx.fillStyle = '#6ee7b7';
      ctx.beginPath(); ctx.arc(0, -32, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(-21, -60, 42, 28, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#475569'; ctx.fillRect(-24, -36, 48, 6);
      // Glowing amber visor slit
      if (!defeated) {
        ctx.shadowColor = '#facc15'; ctx.shadowBlur = 10; ctx.fillStyle = '#facc15';
        ctx.fillRect(-13, -30, 10, 5);
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    function drawMegaUltimateBeam() {
      if (mode !== 'ultimate') return;
      const cfg = THEME_CONFIGS[theme];
      const hy = height * 0.54;
      const startX = width * 0.28;
      const p = clamp(modeTime / 1.85, 0, 1);
      const alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      const bh = (26 + Math.sin(clock * 48) * 5) * alpha;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = cfg.accent2; ctx.shadowBlur = 30;
      const ug = ctx.createLinearGradient(0, hy - bh, 0, hy + bh);
      ug.addColorStop(0, 'rgba(255,255,255,0)');
      ug.addColorStop(0.28, cfg.accent);
      ug.addColorStop(0.5, '#ffffff');
      ug.addColorStop(0.72, cfg.accent2);
      ug.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = ug;
      ctx.fillRect(startX, hy - bh, width - startX, bh * 2);
      ctx.restore();
    }

    function drawTitanBeams() {
      if (theme !== 'titan') return;
      const hy = height * 0.53;
      const startX = width * 0.28;
      const endX = width * 0.74;
      const midX = width * 0.51;
      if (mode === 'attack') {
        const p = clamp(modeTime / 0.9, 0, 1);
        const alpha = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;
        const beamH = (10 + Math.sin(clock * 38) * 3) * alpha;
        ctx.save();
        ctx.globalAlpha = alpha; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 22;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(startX, hy - beamH, (endX - startX) * clamp(p * 3.4, 0, 1), beamH * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(startX, hy - beamH * 0.4, (endX - startX) * clamp(p * 3.4, 0, 1), beamH * 0.8);
        ctx.restore();
      } else if (mode === 'clash') {
        const p = clamp(modeTime / 1.45, 0, 1);
        const alpha = p < 0.8 ? 1 : 1 - (p - 0.8) / 0.2;
        const clashX = clamp(midX + Math.sin(clock * 26) * 14 + (p > 0.45 ? (p - 0.45) * 200 : 0), startX + 40, endX);
        const h1 = 15 + Math.sin(clock * 40) * 3;
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 22; ctx.fillStyle = '#38bdf8';
        ctx.fillRect(startX, hy - h1 * 0.8, clashX - startX, h1 * 1.6);
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(startX, hy - h1 * 0.34, clashX - startX, h1 * 0.68);
        ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 22; ctx.fillStyle = '#a855f7';
        ctx.fillRect(clashX, hy - h1 * 0.8, endX - clashX, h1 * 1.6);
        ctx.fillStyle = '#fae8ff'; ctx.fillRect(clashX, hy - h1 * 0.32, endX - clashX, h1 * 0.64);
        const r = 22 + Math.sin(clock * 48) * 5;
        const og = ctx.createRadialGradient(clashX, hy, 2, clashX, hy, r);
        og.addColorStop(0, '#ffffff'); og.addColorStop(0.5, '#fde047'); og.addColorStop(1, 'rgba(192,132,252,0)');
        ctx.fillStyle = og; ctx.beginPath(); ctx.arc(clashX, hy, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    function drawSpeedLines(intensity) {
      if (intensity <= 0.01) return;
      const cfg = THEME_CONFIGS[theme];
      ctx.save();
      const cx = width * 0.5, cy = height * 0.52;
      ctx.strokeStyle = mode === 'ultimate' ? '#fef08a' : cfg.accent2;
      ctx.globalAlpha = clamp(intensity * 0.45, 0, 0.55);
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + clock * 1.8;
        const r0 = width * 0.22 + ((i * 17) % 30);
        const r1 = width * 0.68;
        ctx.lineWidth = i % 3 === 0 ? 2.2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0 * 0.48);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.48);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawHUD() {
      const cfg = THEME_CONFIGS[theme];
      heroHpDisplay = lerp(heroHpDisplay, heroHp, 0.12);
      bossHpDisplay = lerp(bossHpDisplay, bossHp, 0.1);

      const barW = Math.min(180, width * 0.34);
      const barH = 9;
      const topY = 12;

      ctx.save();
      ctx.font = '800 10.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = '#e0f2fe';
      ctx.textAlign = 'left';
      ctx.fillText(heroName, 12, topY + 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = cfg.accent2;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(12, topY + 11, barW, barH, 5); ctx.fill(); ctx.stroke();
      const hGrad = ctx.createLinearGradient(12, 0, 12 + barW, 0);
      hGrad.addColorStop(0, cfg.heroBar[0]); hGrad.addColorStop(1, cfg.heroBar[1]);
      ctx.fillStyle = hGrad;
      ctx.beginPath(); ctx.roundRect(13, topY + 12, Math.max(2, (barW - 2) * (heroHpDisplay / 100)), barH - 2, 4); ctx.fill();

      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'right';
      ctx.fillText(`${bossName} ${Math.round(bossHp)}%`, width - 12, topY + 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.strokeStyle = cfg.accent;
      ctx.beginPath(); ctx.roundRect(width - 12 - barW, topY + 11, barW, barH, 5); ctx.fill(); ctx.stroke();
      const bGrad = ctx.createLinearGradient(width - 12 - barW, 0, width - 12, 0);
      bGrad.addColorStop(0, cfg.bossBar[0]); bGrad.addColorStop(1, cfg.bossBar[1]);
      ctx.fillStyle = bGrad;
      const bFill = Math.max(0, (barW - 2) * (bossHpDisplay / 100));
      if (bFill > 0.5) {
        ctx.beginPath(); ctx.roundRect(width - 13 - bFill, topY + 12, bFill, barH - 2, 4); ctx.fill();
      }

      if (calloutAlpha > 0.04 && lastCallout) {
        ctx.save();
        ctx.globalAlpha = clamp(calloutAlpha, 0, 1);
        ctx.font = '900 17px "PingFang SC", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = cfg.calloutGlow; ctx.shadowBlur = 16;
        ctx.fillStyle = cfg.calloutColor;
        ctx.fillText(lastCallout, width * 0.5, 36);
        ctx.restore();
      }
      ctx.restore();
    }

    function step(ts) {
      if (destroyed) return;
      if (!lastTs) lastTs = ts;
      const dt = clamp((ts - lastTs) / 1000, 0.004, 0.05);
      lastTs = ts;
      clock += dt;
      modeTime += dt;

      if (mode !== 'idle' && mode !== 'victory' && modeTime >= modeDur) {
        mode = 'idle';
        modeTime = 0;
      }

      shake = Math.max(0, shake - dt * 26);
      flashAlpha = Math.max(0, flashAlpha - dt * 1.45);
      hitFlashBoss = Math.max(0, hitFlashBoss - dt * 3.8);
      hitFlashHero = Math.max(0, hitFlashHero - dt * 3.2);
      calloutAlpha = Math.max(0, calloutAlpha - dt * 0.9);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake * 1.5, (Math.random() - 0.5) * shake * 1.1);
      }

      if (theme === 'delta') drawDeltaBackdrop(dt);
      else if (theme === 'eggy') drawEggyBackdrop();
      else if (theme === 'pvz') drawPvzBackdrop();
      else drawTitanBackdrop(dt);

      if (mode === 'clash' || mode === 'ultimate' || mode === 'victory') {
        drawSpeedLines(mode === 'ultimate' ? 1 : mode === 'victory' ? 0.45 : 0.65);
      }

      const unitScale = clamp(Math.min(width / 600, height / 186), 0.72, 1.15);
      const baseLineY = height * 0.6;
      if (theme === 'delta') {
        drawDeltaHero(width * 0.22, baseLineY, unitScale);
        drawDeltaBoss(width * 0.78, baseLineY - 2, unitScale);
        drawAirdropCrate(dt);
      } else if (theme === 'eggy') {
        drawEggyHero(width * 0.22, baseLineY, unitScale);
        drawEggyBoss(width * 0.78, baseLineY - 2, unitScale);
      } else if (theme === 'pvz') {
        drawPvzHero(width * 0.22, baseLineY, unitScale);
        drawPvzBoss(width * 0.78, baseLineY - 2, unitScale);
      } else {
        drawTitanHero(width * 0.22, baseLineY, unitScale);
        drawTitanBoss(width * 0.78, baseLineY - 4, unitScale);
        drawTitanBeams();
      }
      drawMegaUltimateBeam();

      // Projectiles (tracers & plasma peas)
      projectiles = projectiles.filter((p) => p.life > 0 && p.x < width + 30);
      for (const p of projectiles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        ctx.save();
        ctx.shadowColor = p.glow; ctx.shadowBlur = 14; ctx.fillStyle = p.color;
        if (p.kind === 'tracer') {
          ctx.fillRect(p.x - 16, p.y - 2, 28, 4);
        } else {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Golden Sun Orb shower (PVZ)
      sunOrbs = sunOrbs.filter((s) => s.y < height + 24);
      for (const s of sunOrbs) {
        s.y += s.vy * dt;
        ctx.save();
        ctx.shadowColor = '#fde047'; ctx.shadowBlur = 14; ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(s.x + Math.sin(clock * 3 + s.phase) * 8, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Shockwaves
      shockwaves = shockwaves.filter((w) => w.t < w.dur);
      for (const w of shockwaves) {
        w.t += dt;
        const p = clamp(w.t / w.dur, 0, 1);
        w.r = lerp(8, w.maxR, 1 - Math.pow(1 - p, 3));
        ctx.save();
        ctx.strokeStyle = w.color;
        ctx.lineWidth = (1 - p) * 6;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r, w.r * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Shards / Armor plates
      shards = shards.filter((s) => s.life > 0);
      for (const s of shards) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 260 * dt;
        s.rot += s.vr * dt;
        s.life -= dt;
        ctx.save();
        ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        ctx.globalAlpha = clamp(s.life / s.maxLife, 0, 1);
        ctx.fillStyle = s.color;
        if (s.rectStyle) {
          ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        } else {
          ctx.beginPath(); ctx.moveTo(-s.w / 2, 0); ctx.lineTo(0, -s.h); ctx.lineTo(s.w / 2, 0); ctx.lineTo(0, s.h * 0.6); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }

      // Sparks
      particles = particles.filter((p) => p.life > 0);
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.grav * dt;
        p.life -= dt;
        ctx.save();
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      if (flashAlpha > 0.01) {
        ctx.fillStyle = flashColor;
        ctx.globalAlpha = flashAlpha;
        ctx.fillRect(-20, -20, width + 40, height + 40);
        ctx.globalAlpha = 1;
      }

      drawHUD();
      ctx.restore();

      rafId = window.requestAnimationFrame(step);
    }

    resize();
    rafId = window.requestAnimationFrame(step);

    return {
      resize,
      setTheme,
      trigger,
      setVitals(hHp, bHp) {
        heroHp = clamp(hHp, 0, 100);
        bossHp = clamp(bHp, 0, 100);
      },
      getState() {
        return { theme, mode, heroHp, bossHp, titanHp: bossHp, width, height };
      },
      destroy() {
        destroyed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
      },
    };
  }

  const API = { createBattleFX, THEME_CONFIGS };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.GZ_GRADE1_BATTLE = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
