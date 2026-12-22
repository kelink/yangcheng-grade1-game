// @ts-nocheck
/**
 * 《羊城超能特训营 · 硬表面战术视窗》v7 Canvas 2D 实时遥测引擎
 * - delta: 《三角洲》硬表面战术雷达 / 等高线地形 / 激光锁定终端 (默认)
 * - titan: 《星际穿越》卡冈图雅黑洞引力透镜 + 永恒号深空仪表盘
 * - eggy: 高速突防轨道矢量遥测视图
 * - pvz: 防空阵地同心战术雷达视图
 */
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

const THEME_CONFIGS = {
  delta: {
    heroName: '暗影特战先锋',
    bossName: '重装机甲卫兵',
    accent: '#10B981',
    accent2: '#F59E0B',
    heroBar: ['#10B981', '#34D399'],
    bossBar: ['#F59E0B', '#EF4444'],
    calloutColor: '#FDE68A',
    calloutGlow: '#10B981',
    defaultCallouts: {
      attack: '破甲弹道命中',
      clash: '连击激光锁定',
      ultimate: '空投坐标确认 · 全线突防',
      shield: '装甲护盾格挡',
      victory: '撤离点已安全清空',
    },
  },
  titan: {
    heroName: '永恒号领航艇',
    bossName: '卡冈图雅视界',
    accent: '#F59E0B',
    accent2: '#FDE68A',
    heroBar: ['#FDE68A', '#F59E0B'],
    bossBar: ['#D97706', '#92400E'],
    calloutColor: '#FEF3C7',
    calloutGlow: '#D97706',
    defaultCallouts: {
      attack: '引力弹弓推进',
      clash: '吸积盘共振脉冲',
      ultimate: '奇点轨道穿越完成',
      shield: '隔热装甲偏转',
      victory: '星门坐标同步成功',
    },
  },
  eggy: {
    heroName: '高速突防战车',
    bossName: '重锤合金路障',
    accent: '#F59E0B',
    accent2: '#E2E8F0',
    heroBar: ['#F59E0B', '#FDE68A'],
    bossBar: ['#94A3B8', '#EF4444'],
    calloutColor: '#FEF3C7',
    calloutGlow: '#F59E0B',
    defaultCallouts: {
      attack: '高速矢量撞击',
      clash: '涡轮过载连续突破',
      ultimate: '全功率推进冲线',
      shield: '矢量偏转护盾',
      victory: '赛道遥测冲线',
    },
  },
  pvz: {
    heroName: '防空拦截炮台',
    bossName: '铁甲突袭靶机',
    accent: '#10B981',
    accent2: '#D97706',
    heroBar: ['#10B981', '#6EE7B7'],
    bossBar: ['#F59E0B', '#DC2626'],
    calloutColor: '#D1FAE5',
    calloutGlow: '#10B981',
    defaultCallouts: {
      attack: '高精度激光拦截',
      clash: '脉冲阵列连射',
      ultimate: '全扇区高能清场',
      shield: '合金防线稳固',
      victory: '空域扇区安全',
    },
  },
};

function createBattleFX(canvas, options) {
  if (!canvas || typeof canvas.getContext !== 'function') return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const opts = Object.assign({ theme: 'delta' }, options || {});
  let theme = THEME_CONFIGS[opts.theme] ? opts.theme : 'delta';
  let heroName = opts.heroName || THEME_CONFIGS[theme].heroName;
  let bossName = opts.titanName || opts.bossName || THEME_CONFIGS[theme].bossName;

  let width = 640;
  let height = 172;
  let dpr = 1;
  let rafId = null;
  let destroyed = false;
  let lastTs = 0;
  let clock = 0;

  let mode = 'idle';
  let modeTime = 0;
  let modeDur = 1.6;
  let shake = 0;
  let flashAlpha = 0;
  let flashColor = '#FDE68A';
  let heroHp = 100;
  let bossHp = 100;
  let bossHpDisplay = 100;
  let heroHpDisplay = 100;
  let hitFlashBoss = 0;
  let hitFlashHero = 0;
  let lastCallout = '';
  let calloutAlpha = 0;
  let crateDropY = -60;

  const stars = Array.from({ length: 64 }, (_, i) => ({
    x: ((i * 73.1) % 100) / 100,
    y: ((i * 41.7) % 88) / 100,
    r: 0.6 + ((i * 19) % 10) / 10,
    sp: 0.006 + ((i * 29) % 14) / 1000,
    tw: i * 1.13,
    hue: i % 6 === 0 ? '#FDE68A' : i % 9 === 0 ? '#F59E0B' : '#CBD5E1',
  }));

  let particles = [];
  let shockwaves = [];
  let shards = [];
  let projectiles = [];

  function resize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(280, Math.round(rect.width || 640));
    height = Math.max(142, Math.round(rect.height || 172));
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
    spawnShockwave(width * 0.5, height * 0.54, cfg.accent, width * 0.42, 0.48);
    spawnSparks(width * 0.5, height * 0.54, 14, [cfg.accent, cfg.accent2, '#F1F5F9'], 50, 170);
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
        vy: Math.sin(a) * sp - 18,
        life: 0.36 + Math.random() * 0.48,
        maxLife: 0.9,
        size: 1.4 + Math.random() * 2.6,
        color: palette[i % palette.length],
        drag: 0.93,
        grav: 90,
      });
    }
    if (particles.length > 220) particles = particles.slice(-220);
  }

  function spawnShards(cx, cy, count, colorA, colorB) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 85 + Math.random() * 210;
      shards.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 55,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 10,
        w: 6 + Math.random() * 9,
        h: 3 + Math.random() * 5,
        life: 0.55 + Math.random() * 0.5,
        maxLife: 1.05,
        color: i % 2 === 0 ? colorA : colorB,
      });
    }
    if (shards.length > 60) shards = shards.slice(-60);
  }

  function spawnShockwave(cx, cy, color, maxR, duration) {
    shockwaves.push({ x: cx, y: cy, color, r: 8, maxR, t: 0, dur: duration || 0.5 });
  }

  function spawnProjectile(x, y, vx, vy, r, color, glow) {
    projectiles.push({ x, y, vx, vy, r, color, glow, life: 1.0 });
    if (projectiles.length > 36) projectiles = projectiles.slice(-36);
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
      calloutAlpha = 1.4;
    } else if (cfg.defaultCallouts[mode]) {
      lastCallout = cfg.defaultCallouts[mode];
      calloutAlpha = 1.4;
    }

    const bx = theme === 'titan' ? width * 0.56 : width * 0.77;
    const hx = width * 0.22;
    const midX = width * 0.5;
    const cy = height * 0.55;

    if (mode === 'charge') {
      modeDur = 1.0;
      spawnShockwave(hx, cy, cfg.accent2, Math.min(width, height) * 0.5, 0.6);
    } else if (mode === 'attack') {
      modeDur = 1.15;
      shake = 5.5;
      flashAlpha = 0.16;
      flashColor = cfg.accent2;
      hitFlashBoss = 1;
      for (let i = 0; i < 4; i++) {
        spawnProjectile(hx + 30 + i * 16, cy - 4 + (i % 2) * 4, 560, 0, 3.5, cfg.accent2, cfg.accent);
      }
      spawnShards(bx, cy, 8, cfg.accent2, '#94A3B8');
      spawnSparks(bx, cy, 24, [cfg.accent, cfg.accent2, '#F1F5F9'], 80, 250);
    } else if (mode === 'clash') {
      modeDur = 1.5;
      shake = 8.5;
      flashAlpha = 0.22;
      flashColor = cfg.accent2;
      hitFlashBoss = 1;
      for (let i = 0; i < 6; i++) {
        spawnProjectile(hx + 28 + i * 14, cy - 8 + (i % 3) * 5, 610, 0, 4, '#FDE68A', cfg.accent);
      }
      spawnShards(bx, cy, 12, '#F59E0B', '#64748B');
      spawnSparks(bx, cy, 38, [cfg.accent, cfg.accent2, '#F1F5F9'], 95, 290);
      spawnShockwave(midX, cy, cfg.accent2, height * 0.85, 0.5);
    } else if (mode === 'ultimate') {
      modeDur = 1.85;
      shake = 11;
      flashAlpha = 0.28;
      flashColor = '#FDE68A';
      hitFlashBoss = 1;
      spawnSparks(bx, cy, 64, [cfg.accent, cfg.accent2, '#F1F5F9'], 100, 360);
      spawnShards(bx, cy, 18, cfg.accent, cfg.accent2);
      spawnShockwave(bx, cy, cfg.accent2, width * 0.65, 0.65);
    } else if (mode === 'shield') {
      modeDur = 1.15;
      shake = 4;
      flashAlpha = 0.14;
      flashColor = cfg.accent;
      hitFlashHero = 0.85;
      spawnSparks(hx + 34, cy, 20, [cfg.accent2, cfg.accent, '#E2E8F0'], 55, 185);
      spawnShockwave(hx + 34, cy, cfg.accent2, height * 0.48, 0.42);
    } else if (mode === 'victory') {
      modeDur = 999;
      shake = 7.5;
      flashAlpha = 0.24;
      flashColor = '#FDE68A';
      crateDropY = -50;
      spawnSparks(width * 0.5, cy, 66, [cfg.accent, cfg.accent2, '#F1F5F9'], 85, 330);
      spawnShards(bx, cy, 16, cfg.accent, cfg.accent2);
      spawnShockwave(width * 0.5, cy, cfg.accent2, width * 0.72, 0.78);
    } else {
      modeDur = 999;
    }
  }

  // ==================== 1. DELTA HARD-SURFACE TACTICAL TERMINAL ====================
  function drawDeltaBackdrop() {
    ctx.fillStyle = '#080B0F';
    ctx.fillRect(0, 0, width, height);

    // 1px Tactical coordinate grid
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
    ctx.lineWidth = 1;
    const step = 28;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // Topographic contour wireframe rings (centered right-of-center)
    const cx = width * 0.5;
    const cy = height * 0.54;
    const maxR = Math.min(width, height) * 0.46;
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.lineWidth = 1;
    for (const f of [0.35, 0.65, 0.96]) {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * f, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Topographic contour ellipses
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx * 0.95, cy * 1.04, maxR * 1.45, maxR * 0.48, -0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx * 1.05, cy * 0.96, maxR * 1.15, maxR * 0.34, 0.1, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair axes + degree ticks
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.beginPath();
    ctx.moveTo(cx - maxR * 1.1, cy); ctx.lineTo(cx + maxR * 1.1, cy);
    ctx.moveTo(cx, cy - maxR); ctx.lineTo(cx, cy + maxR);
    ctx.stroke();

    // Sweeping sonar/radar wedge
    const ang = (clock * 1.25) % (Math.PI * 2);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, ang - 0.52, ang);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
    ctx.stroke();

    // Corner lock-on reticle brackets inside viewport
    const pad = 10;
    const blen = 14;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, pad + blen); ctx.lineTo(pad, pad); ctx.lineTo(pad + blen, pad);
    ctx.moveTo(width - pad - blen, pad); ctx.lineTo(width - pad, pad); ctx.lineTo(width - pad, pad + blen);
    ctx.moveTo(pad, height - pad - blen); ctx.lineTo(pad, height - pad); ctx.lineTo(pad + blen, height - pad);
    ctx.moveTo(width - pad - blen, height - pad); ctx.lineTo(width - pad, height - pad); ctx.lineTo(width - pad, height - pad - blen);
    ctx.stroke();
    ctx.restore();
  }

  function drawDeltaUnits(unitScale) {
    const hx = width * 0.21;
    const bx = width * 0.78;
    const cy = height * 0.56;
    const lunge = mode === 'attack' || mode === 'clash' ? 12 : mode === 'ultimate' ? 22 : 0;
    const defeated = bossHp <= 0 || mode === 'victory';

    // Hero: Armored Tactical Recon Pod / Operator Silhouette
    ctx.save();
    ctx.translate(hx + lunge, cy + Math.sin(clock * 2.4) * 2.5);
    ctx.scale(unitScale, unitScale);
    ctx.fillStyle = hitFlashHero > 0.2 ? '#34D399' : '#161D26';
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, -12); ctx.lineTo(14, -18); ctx.lineTo(30, -4); ctx.lineTo(24, 14); ctx.lineTo(-22, 16);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Amber visor + laser sight
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(8, -10, 14, 5);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(30, -4);
    ctx.lineTo((bx - hx - 36) / unitScale, -4);
    ctx.stroke();
    ctx.setLineDash([]);
    if (mode === 'shield') {
      ctx.strokeStyle = '#10B981'; ctx.fillStyle = 'rgba(16, 185, 129, 0.2)'; ctx.lineWidth = 2.5;
      ctx.fillRect(36, -30, 8, 60); ctx.strokeRect(36, -30, 8, 60);
    }
    ctx.restore();

    // Boss: Heavy Chamfered Armor Target Wireframe + Lock Box
    ctx.save();
    const stagger = defeated ? 18 : hitFlashBoss > 0.1 ? hitFlashBoss * 12 : 0;
    ctx.translate(bx + stagger, cy);
    ctx.scale(unitScale, unitScale);
    if (defeated) ctx.globalAlpha = 0.4;
    ctx.fillStyle = hitFlashBoss > 0.25 ? '#FDE68A' : '#10151C';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-28, -24); ctx.lineTo(22, -24); ctx.lineTo(30, -14); ctx.lineTo(30, 22); ctx.lineTo(-20, 22); ctx.lineTo(-28, 12);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Inner radar cross + hit marker
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)'; ctx.lineWidth = 1.2;
    ctx.strokeRect(-14, -12, 28, 24);
    if (!defeated) {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-10, -4, 20, 4);
    }
    if (hitFlashBoss > 0.15) {
      ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-16, -16); ctx.lineTo(-6, -6);
      ctx.moveTo(16, -16); ctx.lineTo(6, -6);
      ctx.moveTo(-16, 16); ctx.lineTo(-6, 6);
      ctx.moveTo(16, 16); ctx.lineTo(6, 6);
      ctx.stroke();
    }
    ctx.restore();

    // Victory airdrop crate
    if (mode === 'victory') {
      const targetY = height * 0.56;
      crateDropY = lerp(crateDropY, targetY, 0.08);
      ctx.save();
      ctx.translate(width * 0.5, crateDropY);
      ctx.fillStyle = '#161D26'; ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2;
      ctx.fillRect(-16, -14, 32, 28); ctx.strokeRect(-16, -14, 32, 28);
      ctx.fillStyle = '#10B981'; ctx.fillRect(-16, -3, 32, 6);
      ctx.restore();
    }
  }

  // ==================== 2. INTERSTELLAR GARGANTUA BLACK HOLE SIMULATION ====================
  function drawGargantuaBackdrop(dt) {
    ctx.fillStyle = '#04060A';
    ctx.fillRect(0, 0, width, height);

    for (const s of stars) {
      s.x -= s.sp * dt * (mode === 'ultimate' ? 5.5 : 0.65);
      if (s.x < 0) s.x += 1;
      ctx.fillStyle = s.hue;
      ctx.globalAlpha = 0.35 + 0.45 * Math.sin(clock * 2.1 + s.tw);
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Gargantua Black Hole centered at (0.55w, 0.54h)
    const gx = width * 0.55;
    const gy = height * 0.54;
    const r = clamp(Math.min(width, height) * 0.21, 26, 44);

    ctx.save();
    // Relativistic accretion glow halo
    const pulse = 1 + Math.sin(clock * 2.6) * 0.04 + (mode === 'ultimate' ? 0.14 : 0);
    const halo = ctx.createRadialGradient(gx, gy, r * 0.6, gx, gy, r * 3.1 * pulse);
    halo.addColorStop(0, 'rgba(253, 230, 138, 0.32)');
    halo.addColorStop(0.35, 'rgba(245, 158, 11, 0.22)');
    halo.addColorStop(0.7, 'rgba(180, 83, 9, 0.07)');
    halo.addColorStop(1, 'rgba(4, 6, 10, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 3.1 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Back-side warped upper gravitational lensing arc
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 1.15, Math.PI * 1.03, Math.PI * 1.97);
    ctx.stroke();

    // Secondary outer photon ring
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 1.28, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Lower warped lensing arc
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 1.11, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();

    // Pitch-black Event Horizon Core
    ctx.fillStyle = '#020305';
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();

    // Incandescent equatorial Accretion Disk sweeping in front
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(-0.07);
    const diskW = r * 3.4;
    const diskGrad = ctx.createLinearGradient(-diskW, 0, diskW, 0);
    diskGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
    diskGrad.addColorStop(0.22, 'rgba(217, 119, 6, 0.85)');
    diskGrad.addColorStop(0.38, '#FEF3C7');
    diskGrad.addColorStop(0.5, '#F59E0B');
    diskGrad.addColorStop(0.68, '#FDE68A');
    diskGrad.addColorStop(0.84, 'rgba(217, 119, 6, 0.6)');
    diskGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');

    ctx.strokeStyle = diskGrad;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, diskW, r * 0.28, 0, -0.1, Math.PI + 0.1);
    ctx.stroke();

    // Fine spinning plasma streaks on disk
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
    ctx.lineWidth = 1.8;
    const rotPhase = (clock * 1.6) % (Math.PI * 2);
    ctx.beginPath();
    ctx.ellipse(0, 2, diskW * 0.82, r * 0.2, 0, rotPhase, rotPhase + 1.1);
    ctx.stroke();
    ctx.restore();

    // Endurance Orbital Telemetry Ring ticks around viewport perimeter
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 2.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawEnduranceCraft(unitScale) {
    const hx = width * 0.21;
    const cy = height * 0.56 + Math.sin(clock * 2.2) * 3;
    const lunge = mode === 'attack' || mode === 'clash' ? 16 : mode === 'ultimate' ? 28 : 0;

    ctx.save();
    ctx.translate(hx + lunge, cy);
    ctx.scale(unitScale, unitScale);

    // Ranger-inspired sleek silver-titanium shuttle
    ctx.fillStyle = hitFlashHero > 0.2 ? '#FDE68A' : '#1E293B';
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(-14, -15);
    ctx.lineTo(-24, -8);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-24, 8);
    ctx.lineTo(-14, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit amber slit
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.lineTo(2, -4); ctx.lineTo(2, 4); ctx.closePath();
    ctx.fill();

    // Plasma thruster plume
    const pLen = 14 + Math.sin(clock * 24) * 4 + (mode === 'ultimate' ? 16 : 0);
    const pGrad = ctx.createLinearGradient(-22, 0, -22 - pLen, 0);
    pGrad.addColorStop(0, '#FEF3C7');
    pGrad.addColorStop(0.5, '#F59E0B');
    pGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -5); ctx.lineTo(-22 - pLen, 0); ctx.lineTo(-22, 5); ctx.closePath();
    ctx.fill();

    if (mode === 'shield') {
      ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(6, 0, 32, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== 3. VECTOR TELEMETRY (EGGY / PVZ COMPAT) ====================
  function drawTelemetryTrackBackdrop() {
    ctx.fillStyle = '#090C12';
    ctx.fillRect(0, 0, width, height);
    const floorY = height * 0.56;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(width, floorY); ctx.stroke();

    const speed = mode === 'ultimate' ? 240 : 120;
    const off = (clock * speed) % 56;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.lineWidth = 2;
    for (let x = -off; x < width + 56; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, floorY + 10); ctx.lineTo(x + 18, height * 0.78); ctx.lineTo(x, height - 8);
      ctx.stroke();
    }
  }

  function drawHUD() {
    const cfg = THEME_CONFIGS[theme];
    heroHpDisplay = lerp(heroHpDisplay, heroHp, 0.12);
    bossHpDisplay = lerp(bossHpDisplay, bossHp, 0.1);

    const barW = Math.min(168, width * 0.32);
    const barH = 7;
    const topY = 12;

    ctx.save();
    ctx.font = '700 11px "JetBrains Mono", "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = 'left';
    ctx.fillText(heroName, 14, topY + 7);
    ctx.fillStyle = 'rgba(16, 21, 28, 0.88)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.fillRect(14, topY + 12, barW, barH);
    ctx.strokeRect(14, topY + 12, barW, barH);
    const hGrad = ctx.createLinearGradient(14, 0, 14 + barW, 0);
    hGrad.addColorStop(0, cfg.heroBar[0]); hGrad.addColorStop(1, cfg.heroBar[1]);
    ctx.fillStyle = hGrad;
    ctx.fillRect(15, topY + 13, Math.max(2, (barW - 2) * (heroHpDisplay / 100)), barH - 2);

    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'right';
    ctx.fillText(`${bossName} ${Math.round(bossHp)}%`, width - 14, topY + 7);
    ctx.fillStyle = 'rgba(16, 21, 28, 0.88)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.fillRect(width - 14 - barW, topY + 12, barW, barH);
    ctx.strokeRect(width - 14 - barW, topY + 12, barW, barH);
    const bGrad = ctx.createLinearGradient(width - 14 - barW, 0, width - 14, 0);
    bGrad.addColorStop(0, cfg.bossBar[0]); bGrad.addColorStop(1, cfg.bossBar[1]);
    ctx.fillStyle = bGrad;
    const bFill = Math.max(0, (barW - 2) * (bossHpDisplay / 100));
    if (bFill > 0.5) {
      ctx.fillRect(width - 15 - bFill, topY + 13, bFill, barH - 2);
    }

    // Bottom subtle telemetry coordinate readout
    ctx.textAlign = 'left';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    const modeLabel = theme === 'titan' ? 'SYS // GARGANTUA-SIM' : theme === 'delta' ? 'SYS // DELTA-RADAR' : theme === 'eggy' ? 'SYS // VECTOR-TRACK' : 'SYS // SECTOR-GRID';
    ctx.fillText(modeLabel, 14, height - 10);

    if (calloutAlpha > 0.04 && lastCallout) {
      ctx.save();
      ctx.globalAlpha = clamp(calloutAlpha, 0, 1);
      ctx.font = '800 14px "PingFang SC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = cfg.calloutColor;
      ctx.fillText(lastCallout, width * 0.5, 34);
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
      ctx.translate((Math.random() - 0.5) * shake * 1.2, (Math.random() - 0.5) * shake * 0.9);
    }

    const unitScale = clamp(Math.min(width / 600, height / 172), 0.72, 1.15);
    if (theme === 'titan') {
      drawGargantuaBackdrop(dt);
      drawEnduranceCraft(unitScale);
    } else if (theme === 'eggy') {
      drawTelemetryTrackBackdrop();
      drawDeltaUnits(unitScale);
    } else {
      drawDeltaBackdrop();
      drawDeltaUnits(unitScale);
    }

    // Projectiles
    projectiles = projectiles.filter((p) => p.life > 0 && p.x < width + 30);
    for (const p of projectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 14, p.y - 1.5, 24, 3);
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
      ctx.lineWidth = (1 - p) * 3.5;
      ctx.globalAlpha = (1 - p) * 0.75;
      ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r, w.r * 0.52, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Shards
    shards = shards.filter((s) => s.life > 0);
    for (const s of shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 220 * dt;
      s.rot += s.vr * dt;
      s.life -= dt;
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.rot);
      ctx.globalAlpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.fillStyle = s.color;
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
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

export { createBattleFX, THEME_CONFIGS };
export const BATTLE_FX_API = { createBattleFX, THEME_CONFIGS };
export default BATTLE_FX_API;
