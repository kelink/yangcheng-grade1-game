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
    heroName: '苍鹰队长',
    bossName: '铁隼靶机',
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
  let fxTimer = null;

  const embers = Array.from({ length: 22 }, (_, i) => ({
    x: ((i * 61.3) % 100) / 100,
    y: ((i * 37.9) % 100) / 100,
    r: 0.9 + ((i * 17) % 12) / 10,
    vx: 0.008 + ((i * 13) % 10) / 1200,
    vy: -0.012 - ((i * 23) % 14) / 1100,
    tw: i * 1.4,
    hue: i % 3 === 0 ? '#10B981' : '#FDE68A',
  }));

  let particles = [];
  let shockwaves = [];
  let shards = [];
  let projectiles = [];
  let beams = [];

  function syncStageDomFx(nextMode) {
    const host = canvas.parentElement;
    if (!host) return;
    if (nextMode) {
      host.dataset.fx = nextMode;
      if (fxTimer) window.clearTimeout(fxTimer);
      if (nextMode !== 'idle' && nextMode !== 'victory') {
        fxTimer = window.setTimeout(() => {
          if (host.dataset.fx === nextMode) host.dataset.fx = 'idle';
        }, 680);
      }
    }
    host.dataset.bossDefeated = bossHp <= 0 || mode === 'victory' ? '1' : '0';
  }

  function resize() {
    if (destroyed) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(280, Math.round(rect.width || 640));
    height = Math.max(150, Math.round(rect.height || 210));
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  function setTheme(_nextTheme, names) {
    theme = 'delta';
    const cfg = THEME_CONFIGS.delta;
    heroName = (names && names.heroName) || cfg.heroName;
    bossName = (names && names.bossName) || cfg.bossName;
    spawnShockwave(width * 0.5, height * 0.54, cfg.accent, width * 0.42, 0.48);
    spawnSparks(width * 0.5, height * 0.54, 14, [cfg.accent, cfg.accent2, '#F1F5F9'], 50, 170);
    return theme;
  }

  function spawnBeam(x1, y1, x2, y2, color, coreColor, thickness, dur) {
    beams.push({ x1, y1, x2, y2, color, coreColor, thickness: thickness || 5, t: 0, dur: dur || 0.28 });
    if (beams.length > 8) beams = beams.slice(-8);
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

    const hx = width * 0.22;
    const bx = width * 0.78;
    const midX = width * 0.5;
    const cy = height * 0.55;
    syncStageDomFx(mode);

    if (mode === 'charge') {
      modeDur = 1.0;
      spawnShockwave(hx, cy, cfg.accent2, Math.min(width, height) * 0.48, 0.6);
    } else if (mode === 'attack') {
      modeDur = 1.15;
      shake = 5.5;
      flashAlpha = 0.14;
      flashColor = cfg.accent2;
      hitFlashBoss = 1;
      spawnBeam(hx + 34, cy - 2, bx - 22, cy - 2, cfg.accent, '#ECFDF5', 4.5, 0.26);
      for (let i = 0; i < 4; i++) {
        spawnProjectile(hx + 30 + i * 18, cy - 4 + (i % 2) * 5, 600, 0, 3.2, cfg.accent2, cfg.accent);
      }
      spawnShards(bx, cy, 9, cfg.accent2, '#94A3B8');
      spawnSparks(bx, cy, 26, [cfg.accent, cfg.accent2, '#F1F5F9'], 85, 250);
      spawnShockwave(bx, cy, cfg.accent2, height * 0.38, 0.38);
    } else if (mode === 'clash') {
      modeDur = 1.5;
      shake = 8.5;
      flashAlpha = 0.2;
      flashColor = cfg.accent2;
      hitFlashBoss = 1;
      spawnBeam(hx + 34, cy - 4, bx - 20, cy - 4, cfg.accent2, '#FEF3C7', 7, 0.34);
      for (let i = 0; i < 6; i++) {
        spawnProjectile(hx + 28 + i * 14, cy - 8 + (i % 3) * 5, 640, 0, 3.8, '#FDE68A', cfg.accent);
      }
      spawnShards(bx, cy, 12, '#F59E0B', '#64748B');
      spawnSparks(bx, cy, 40, [cfg.accent, cfg.accent2, '#F1F5F9'], 95, 290);
      spawnShockwave(midX, cy, cfg.accent2, height * 0.72, 0.5);
    } else if (mode === 'ultimate') {
      modeDur = 1.85;
      shake = 11;
      flashAlpha = 0.24;
      flashColor = '#FDE68A';
      hitFlashBoss = 1;
      spawnBeam(hx + 34, cy, bx - 16, cy, '#10B981', '#FFFFFF', 10, 0.44);
      spawnBeam(hx + 34, cy - 6, bx - 16, cy + 4, '#F59E0B', '#FEF3C7', 5, 0.36);
      spawnSparks(bx, cy, 68, [cfg.accent, cfg.accent2, '#F1F5F9'], 100, 360);
      spawnShards(bx, cy, 18, cfg.accent, cfg.accent2);
      spawnShockwave(bx, cy, cfg.accent2, width * 0.58, 0.65);
    } else if (mode === 'shield') {
      modeDur = 1.15;
      shake = 4;
      flashAlpha = 0.12;
      flashColor = cfg.accent;
      hitFlashHero = 0.85;
      spawnSparks(hx + 44, cy, 22, [cfg.accent2, cfg.accent, '#E2E8F0'], 55, 185);
      spawnShockwave(hx + 44, cy, cfg.accent, height * 0.44, 0.42);
    } else if (mode === 'victory') {
      modeDur = 999;
      shake = 7.5;
      flashAlpha = 0.22;
      flashColor = '#FDE68A';
      crateDropY = -50;
      spawnSparks(width * 0.5, cy, 66, [cfg.accent, cfg.accent2, '#F1F5F9'], 85, 330);
      spawnShards(bx, cy, 16, cfg.accent, cfg.accent2);
      spawnShockwave(width * 0.5, cy, cfg.accent2, width * 0.65, 0.78);
    } else {
      modeDur = 999;
    }
  }

  // ==================== 1. TRANSPARENT CINEMATIC VFX OVERLAY ====================
  function drawAmbientVfx(dt) {
    // Low-opacity radar ping arc across the courtyard center
    const cx = width * 0.5;
    const cy = height * 0.58;
    const maxR = Math.min(width, height) * 0.42;
    const pulse = (clock * 0.42) % 1;
    ctx.save();
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = (1 - pulse) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, maxR * (0.28 + pulse * 0.95), maxR * (0.1 + pulse * 0.34), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle sweeping sightline between left hero and right drone
    ctx.globalAlpha = 0.22 + Math.sin(clock * 3) * 0.08;
    ctx.strokeStyle = mode === 'ultimate' ? '#FDE68A' : '#10B981';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(width * 0.27, height * 0.54);
    ctx.lineTo(width * 0.73, height * 0.54);
    ctx.stroke();
    ctx.setLineDash([]);

    // Drifting golden dust & ember motes
    for (const m of embers) {
      m.x = (m.x + m.vx * dt) % 1;
      m.y = m.y + m.vy * dt;
      if (m.y < -0.05) { m.y = 1.04; m.x = (m.x + 0.37) % 1; }
      const alpha = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(clock * 2.2 + m.tw));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.hue;
      ctx.beginPath();
      ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Shield pulse arc beside hero standee on miss/guard
    if (mode === 'shield') {
      ctx.save();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3;
      ctx.globalAlpha = clamp(1 - modeTime / modeDur, 0.15, 0.85);
      ctx.beginPath();
      ctx.arc(width * 0.27, height * 0.54, height * 0.26, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    // Victory airdrop crate drop
    if (mode === 'victory') {
      const targetY = height * 0.56;
      crateDropY = lerp(crateDropY, targetY, 0.08);
      ctx.save();
      ctx.translate(width * 0.5, crateDropY);
      ctx.fillStyle = '#10151C';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.fillRect(-16, -13, 32, 26);
      ctx.strokeRect(-16, -13, 32, 26);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(-16, -2, 32, 4);
      ctx.restore();
    }
  }

  function drawHUD() {
    const cfg = THEME_CONFIGS[theme];
    heroHpDisplay = lerp(heroHpDisplay, heroHp, 0.12);
    bossHpDisplay = lerp(bossHpDisplay, bossHp, 0.1);

    const barW = Math.min(176, Math.max(98, width * 0.31));
    const barH = 7;
    const topY = 10;

    ctx.save();
    // Crisp high-contrast label backing via subtle dark shadow
    ctx.shadowColor = 'rgba(4, 6, 10, 0.92)';
    ctx.shadowBlur = 6;
    ctx.font = '800 11px "JetBrains Mono", "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.fillText(heroName, 12, topY + 9);
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(8, 11, 15, 0.85)';
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
    ctx.lineWidth = 1;
    ctx.fillRect(12, topY + 14, barW, barH);
    ctx.strokeRect(12, topY + 14, barW, barH);
    const hGrad = ctx.createLinearGradient(12, 0, 12 + barW, 0);
    hGrad.addColorStop(0, cfg.heroBar[0]); hGrad.addColorStop(1, cfg.heroBar[1]);
    ctx.fillStyle = hGrad;
    ctx.fillRect(13, topY + 15, Math.max(2, (barW - 2) * (heroHpDisplay / 100)), barH - 2);

    ctx.shadowColor = 'rgba(4, 6, 10, 0.92)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#FDE68A';
    ctx.textAlign = 'right';
    ctx.fillText(`${bossName}  ${Math.round(bossHp)}%`, width - 12, topY + 9);
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(8, 11, 15, 0.85)';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.fillRect(width - 12 - barW, topY + 14, barW, barH);
    ctx.strokeRect(width - 12 - barW, topY + 14, barW, barH);
    const bGrad = ctx.createLinearGradient(width - 12 - barW, 0, width - 12, 0);
    bGrad.addColorStop(0, cfg.bossBar[0]); bGrad.addColorStop(1, cfg.bossBar[1]);
    ctx.fillStyle = bGrad;
    const bFill = Math.max(0, (barW - 2) * (bossHpDisplay / 100));
    if (bFill > 0.5) {
      ctx.fillRect(width - 13 - bFill, topY + 15, bFill, barH - 2);
    }

    if (calloutAlpha > 0.04 && lastCallout) {
      ctx.save();
      ctx.globalAlpha = clamp(calloutAlpha, 0, 1);
      ctx.font = '800 13px "PingFang SC", system-ui, sans-serif';
      const tw = ctx.measureText(lastCallout).width;
      const pw = tw + 22;
      ctx.fillStyle = 'rgba(8, 11, 15, 0.86)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
      ctx.lineWidth = 1;
      ctx.fillRect(width * 0.5 - pw / 2, topY + 26, pw, 22);
      ctx.strokeRect(width * 0.5 - pw / 2, topY + 26, pw, 22);
      ctx.textAlign = 'center';
      ctx.fillStyle = cfg.calloutColor;
      ctx.fillText(lastCallout, width * 0.5, topY + 41.5);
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
    ctx.clearRect(0, 0, width, height);
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake * 1.1, (Math.random() - 0.5) * shake * 0.8);
    }

    drawAmbientVfx(dt);

    // Tracer / laser beams
    beams = beams.filter((b) => b.t < b.dur);
    for (const b of beams) {
      b.t += dt;
      const a = 1 - b.t / b.dur;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = a * 0.65;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.thickness * (0.6 + a * 0.9);
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.globalAlpha = a;
      ctx.strokeStyle = b.coreColor;
      ctx.lineWidth = Math.max(1.5, b.thickness * 0.36);
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.restore();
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
    setNames(hName, bName) {
      if (hName) heroName = hName;
      if (bName) bossName = bName;
    },
    trigger,
    setVitals(hHp, bHp) {
      heroHp = clamp(hHp, 0, 100);
      bossHp = clamp(bHp, 0, 100);
      syncStageDomFx();
    },
    getState() {
      return { theme, mode, heroHp, bossHp, titanHp: bossHp, width, height };
    },
    destroy() {
      destroyed = true;
      if (fxTimer) window.clearTimeout(fxTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
    },
  };
}

export { createBattleFX, THEME_CONFIGS };
export const BATTLE_FX_API = { createBattleFX, THEME_CONFIGS };
export default BATTLE_FX_API;
