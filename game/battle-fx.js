/**
 * 《羊城小状元：早茶闯关记》v4 电影级科幻对决 Canvas 2D VFX 引擎
 * 原创角色（零版权素材、零血腥，纯能量特效）：
 * - 英雄：「苍穹光刃战士」(Skyblade Guardian) —— 银蓝金合金装甲、青光护目 visor、流光能量披风、等离子光刃与六角能量盾
 * - 首领：「深空紫晶泰坦」(Amethyst Titan) —— 黑曜石紫金重甲、星轨拳套能量环、暗紫水晶护盾
 * 支持状态：idle | charge | attack | clash | ultimate | shield | victory
 */
(function (root) {
  'use strict';

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createBattleFX(canvas, options) {
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const opts = Object.assign({ heroName: '苍穹光刃战士', titanName: '深空紫晶泰坦' }, options || {});
    let width = 640;
    let height = 186;
    let dpr = 1;
    let rafId = null;
    let destroyed = false;
    let lastTs = 0;
    let clock = 0;

    // Battle visual state
    let mode = 'idle'; // idle | charge | attack | clash | ultimate | shield | victory
    let modeTime = 0;
    let modeDur = 1.6;
    let shake = 0;
    let flashAlpha = 0;
    let flashColor = '#ffffff';
    let heroHp = 100;
    let titanHp = 100;
    let titanHpDisplay = 100;
    let heroHpDisplay = 100;
    let hitFlashTitan = 0;
    let hitFlashHero = 0;
    let lastCallout = '';
    let calloutAlpha = 0;

    // Background stars & embers
    const stars = Array.from({ length: 58 }, (_, i) => ({
      x: ((i * 73.1) % 100) / 100,
      y: ((i * 41.7) % 85) / 100,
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
      r: 1.2 + Math.random() * 2.2,
      life: Math.random(),
      color: i % 3 === 0 ? '#38bdf8' : i % 3 === 1 ? '#fbbf24' : '#c084fc',
    }));

    let particles = [];
    let shockwaves = [];
    let shards = [];

    function resize() {
      if (destroyed) return;
      const rect = canvas.getBoundingClientRect();
      width = Math.max(280, Math.round(rect.width || 640));
      height = Math.max(150, Math.round(rect.height || 186));
      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    function spawnSparks(cx, cy, count, palette, speedMin, speedMax) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speedMin + Math.random() * (speedMax - speedMin);
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 20,
          life: 0.45 + Math.random() * 0.55,
          maxLife: 1,
          size: 1.8 + Math.random() * 3.6,
          color: palette[i % palette.length],
          drag: 0.94,
          grav: 120,
        });
      }
      if (particles.length > 260) particles = particles.slice(-260);
    }

    function spawnShards(cx, cy, count, colorA, colorB) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 90 + Math.random() * 240;
        shards.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 60,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 12,
          w: 6 + Math.random() * 11,
          h: 3 + Math.random() * 7,
          life: 0.65 + Math.random() * 0.5,
          maxLife: 1.15,
          color: i % 2 === 0 ? colorA : colorB,
        });
      }
      if (shards.length > 60) shards = shards.slice(-60);
    }

    function spawnShockwave(cx, cy, color, maxR, duration) {
      shockwaves.push({ x: cx, y: cy, color, r: 8, maxR, t: 0, dur: duration || 0.55 });
    }

    function trigger(nextMode, payload) {
      const p = payload || {};
      mode = nextMode || 'idle';
      modeTime = 0;
      if (typeof p.titanHp === 'number') titanHp = clamp(p.titanHp, 0, 100);
      if (typeof p.heroHp === 'number') heroHp = clamp(p.heroHp, 0, 100);
      if (p.callout) {
        lastCallout = p.callout;
        calloutAlpha = 1.4;
      }

      const tx = width * 0.77;
      const hx = width * 0.23;
      const midX = width * 0.5;
      const cy = height * 0.54;

      if (mode === 'charge') {
        modeDur = 1.1;
        spawnShockwave(hx, cy, '#38bdf8', Math.min(width, height) * 0.55, 0.7);
      } else if (mode === 'attack') {
        modeDur = 1.25;
        shake = 7;
        flashAlpha = 0.28;
        flashColor = '#38bdf8';
        hitFlashTitan = 1;
        spawnSparks(tx, cy, 34, ['#38bdf8', '#fde047', '#ffffff', '#7dd3fc'], 80, 290);
        spawnShockwave(tx, cy, '#38bdf8', height * 0.85, 0.48);
        if (!p.callout) lastCallout = '光刃斩!';
        calloutAlpha = 1.3;
      } else if (mode === 'clash') {
        modeDur = 1.65;
        shake = 11;
        flashAlpha = 0.36;
        flashColor = '#fde047';
        hitFlashTitan = 1;
        spawnSparks(midX, cy, 56, ['#38bdf8', '#fde047', '#c084fc', '#ffffff'], 90, 340);
        spawnShockwave(midX, cy, '#fde047', height * 1.1, 0.62);
        spawnShockwave(midX, cy, '#c084fc', height * 0.85, 0.5);
        spawnShards(tx, cy, 12, '#c084fc', '#fde047');
        if (!p.callout) lastCallout = '双束对波!';
        calloutAlpha = 1.5;
      } else if (mode === 'ultimate') {
        modeDur = 2.05;
        shake = 16;
        flashAlpha = 0.52;
        flashColor = '#fef08a';
        hitFlashTitan = 1;
        spawnSparks(tx, cy, 85, ['#fde047', '#38bdf8', '#ffffff', '#f472b6', '#c084fc'], 110, 420);
        spawnShards(tx, cy, 24, '#a855f7', '#fde047');
        spawnShockwave(tx, cy, '#fde047', width * 0.72, 0.72);
        spawnShockwave(midX, cy, '#38bdf8', width * 0.58, 0.62);
        if (!p.callout) lastCallout = '终极裂空斩!';
        calloutAlpha = 1.75;
      } else if (mode === 'shield') {
        modeDur = 1.25;
        shake = 5;
        flashAlpha = 0.2;
        flashColor = '#a855f7';
        hitFlashHero = 0.85;
        spawnSparks(hx + 34, cy, 28, ['#c084fc', '#38bdf8', '#e0f2fe'], 60, 210);
        spawnShockwave(hx + 34, cy, '#38bdf8', height * 0.52, 0.45);
        if (!p.callout) lastCallout = '护盾格挡!';
        calloutAlpha = 1.3;
      } else if (mode === 'victory') {
        modeDur = 999;
        shake = 10;
        flashAlpha = 0.45;
        flashColor = '#fde047';
        spawnSparks(width * 0.5, cy, 90, ['#fde047', '#38bdf8', '#ffffff', '#34d399'], 90, 380);
        spawnShards(tx, cy, 22, '#c084fc', '#f472b6');
        spawnShockwave(width * 0.5, cy, '#fde047', width * 0.8, 0.85);
        if (!p.callout) lastCallout = 'BOSS 破盾击破!';
        calloutAlpha = 2.0;
      } else {
        modeDur = 999;
      }
    }

    // ==================== 场景绘制 ====================
    function drawBackdrop(dt) {
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, '#050b1d');
      g.addColorStop(0.45, '#0c1636');
      g.addColorStop(0.76, '#19123b');
      g.addColorStop(1, '#090b1a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);

      // Nebula glows (cyan left, violet right)
      const leftNeb = ctx.createRadialGradient(width * 0.2, height * 0.42, 8, width * 0.2, height * 0.42, width * 0.36);
      leftNeb.addColorStop(0, 'rgba(14, 165, 233, 0.28)');
      leftNeb.addColorStop(0.55, 'rgba(37, 99, 235, 0.1)');
      leftNeb.addColorStop(1, 'rgba(5, 11, 29, 0)');
      ctx.fillStyle = leftNeb;
      ctx.fillRect(0, 0, width, height);

      const rightNeb = ctx.createRadialGradient(width * 0.8, height * 0.38, 10, width * 0.8, height * 0.38, width * 0.38);
      rightNeb.addColorStop(0, 'rgba(168, 85, 247, 0.32)');
      rightNeb.addColorStop(0.5, 'rgba(126, 34, 206, 0.12)');
      rightNeb.addColorStop(1, 'rgba(9, 11, 26, 0)');
      ctx.fillStyle = rightNeb;
      ctx.fillRect(0, 0, width, height);

      // Twinkling stars
      for (const s of stars) {
        s.x -= s.sp * dt * (mode === 'ultimate' ? 6 : mode === 'clash' ? 2.8 : 0.7);
        if (s.x < 0) s.x += 1;
        const alpha = 0.45 + 0.45 * Math.sin(clock * 2.4 + s.tw);
        ctx.fillStyle = s.hue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Perspective horizon grid floor
      const floorY = height * 0.76;
      const horizonGlow = ctx.createLinearGradient(0, floorY - 12, 0, height);
      horizonGlow.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      horizonGlow.addColorStop(0.25, 'rgba(30, 58, 138, 0.24)');
      horizonGlow.addColorStop(1, 'rgba(2, 6, 23, 0.86)');
      ctx.fillStyle = horizonGlow;
      ctx.fillRect(0, floorY, width, height - floorY);

      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(width, floorY);
      ctx.stroke();

      // Horizontal depth lines
      for (let i = 1; i <= 3; i++) {
        const yy = floorY + Math.pow(i / 3, 1.5) * (height - floorY);
        ctx.globalAlpha = 0.12 + i * 0.05;
        ctx.beginPath();
        ctx.moveTo(0, yy);
        ctx.lineTo(width, yy);
        ctx.stroke();
      }
      // Radial perspective lines
      const vpX = width * 0.5;
      ctx.globalAlpha = 0.14;
      for (let k = -6; k <= 6; k++) {
        ctx.beginPath();
        ctx.moveTo(vpX + k * 28, floorY);
        ctx.lineTo(vpX + k * 110, height);
        ctx.stroke();
      }
      ctx.restore();

      // Drifting energy embers
      for (const e of embers) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.y < 0) { e.y = 1; e.x = Math.random(); }
        if (e.x < 0) e.x = 1;
        if (e.x > 1) e.x = 0;
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 0.38;
        ctx.beginPath();
        ctx.arc(e.x * width, e.y * height, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawSpeedLines(intensity) {
      if (intensity <= 0.01) return;
      ctx.save();
      const cx = width * 0.5;
      const cy = height * 0.52;
      const count = 28;
      ctx.strokeStyle = mode === 'ultimate' ? '#fef08a' : '#7dd3fc';
      ctx.globalAlpha = clamp(intensity * 0.52, 0, 0.6);
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + clock * 1.9;
        const r0 = width * 0.2 + ((i * 17) % 35);
        const r1 = width * 0.7;
        ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0 * 0.5);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1 * 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ==================== 原创角色 1：苍穹光刃战士 ====================
    function drawHero(x, y, scale) {
      const bob = Math.sin(clock * 3.1) * 4.2;
      const lunge =
        mode === 'attack'
          ? Math.sin(clamp(modeTime / 0.55, 0, 1) * Math.PI) * 32
          : mode === 'ultimate'
            ? Math.sin(clamp(modeTime / 0.75, 0, 1) * Math.PI) * 48
            : mode === 'clash'
              ? 14
              : mode === 'shield'
                ? -10
                : 0;

      ctx.save();
      ctx.translate(x + lunge, y + bob);
      ctx.scale(scale, scale);

      // Ground glow ring
      ctx.save();
      ctx.fillStyle = mode === 'ultimate' ? 'rgba(253,224,71,0.34)' : 'rgba(56,189,248,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 56, 38, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Volumetric flowing crimson-gold energy cape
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
      ctx.closePath();
      ctx.fill();

      // Back power aura when charging/attacking/ultimate
      if (mode === 'charge' || mode === 'clash' || mode === 'ultimate' || mode === 'victory') {
        const auraR = 52 + Math.sin(clock * 12) * 7;
        const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, auraR);
        aura.addColorStop(0, mode === 'ultimate' || mode === 'victory' ? 'rgba(253,224,71,0.55)' : 'rgba(56,189,248,0.45)');
        aura.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 2, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Armored legs
      const legGrad = ctx.createLinearGradient(-16, 18, 18, 54);
      legGrad.addColorStop(0, '#cbd5e1');
      legGrad.addColorStop(1, '#334155');
      ctx.fillStyle = legGrad;
      // Back leg
      ctx.beginPath();
      ctx.moveTo(-12, 18); ctx.lineTo(-22, 52); ctx.lineTo(-10, 52); ctx.lineTo(-1, 22);
      ctx.closePath(); ctx.fill();
      // Front leg
      ctx.beginPath();
      ctx.moveTo(4, 18); ctx.lineTo(18, 52); ctx.lineTo(6, 52); ctx.lineTo(-3, 22);
      ctx.closePath(); ctx.fill();

      // Sculpted torso armor
      const armorGrad = ctx.createLinearGradient(-20, -24, 24, 22);
      armorGrad.addColorStop(0, hitFlashHero > 0.2 ? '#e0f2fe' : '#e2e8f0');
      armorGrad.addColorStop(0.5, '#2563eb');
      armorGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = armorGrad;
      ctx.beginPath();
      ctx.moveTo(-16, -24);
      ctx.lineTo(18, -22);
      ctx.lineTo(22, -4);
      ctx.lineTo(12, 22);
      ctx.lineTo(-12, 22);
      ctx.lineTo(-18, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Shoulder pauldrons (gold trim)
      ctx.fillStyle = '#1e3a8a';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-18, -18, 12, 8, -0.35, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(20, -16, 12, 8, 0.35, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Chest arc core
      const coreGlow = ctx.createRadialGradient(5, -6, 1, 5, -6, 13);
      coreGlow.addColorStop(0, '#ffffff');
      coreGlow.addColorStop(0.45, '#38bdf8');
      coreGlow.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = coreGlow;
      ctx.beginPath(); ctx.arc(5, -6, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(5, -13); ctx.lineTo(12, -6); ctx.lineTo(5, 2); ctx.lineTo(-2, -6);
      ctx.closePath(); ctx.fill();

      // Sleek helmet & glowing cyan visor
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(3, -38, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.moveTo(-10, -40); ctx.lineTo(4, -54); ctx.lineTo(15, -40); ctx.closePath();
      ctx.fill();
      // Visor glow
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(0, -40); ctx.lineTo(16, -39); ctx.lineTo(14, -34); ctx.lineTo(1, -35);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      // Forward arm + glowing Plasma Skyblade
      const armRot =
        mode === 'attack' || mode === 'ultimate'
          ? -0.05
          : mode === 'clash'
            ? 0.02
            : -0.35 + Math.sin(clock * 2.5) * 0.06;
      ctx.save();
      ctx.translate(18, -10);
      ctx.rotate(armRot);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, -5, 22, 10);
      // Blade emitter
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(19, -7, 8, 14);
      // Glowing energy blade
      ctx.shadowColor = mode === 'ultimate' ? '#fde047' : '#38bdf8';
      ctx.shadowBlur = 18;
      const bladeLen = mode === 'ultimate' ? 68 : mode === 'attack' ? 54 : 38;
      const bGrad = ctx.createLinearGradient(26, 0, 26 + bladeLen, 0);
      bGrad.addColorStop(0, '#ffffff');
      bGrad.addColorStop(0.35, mode === 'ultimate' ? '#fde047' : '#38bdf8');
      bGrad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(26, -5);
      ctx.lineTo(26 + bladeLen, 0);
      ctx.lineTo(26, 5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      // Hexagonal Energy Shield on wrong-answer defend!
      if (mode === 'shield') {
        const sAlpha = clamp(1 - modeTime / modeDur + 0.25, 0, 1);
        ctx.save();
        ctx.translate(46, -4);
        ctx.globalAlpha = sAlpha;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 20;
        ctx.strokeStyle = '#7dd3fc';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          const px = Math.cos(a) * 32;
          const py = Math.sin(a) * 44;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    // ==================== 原创角色 2：深空紫晶泰坦 ====================
    function drawTitan(x, y, scale) {
      const bob = Math.sin(clock * 2.1 + 1.2) * 3.5;
      const defeated = titanHp <= 0 || mode === 'victory';
      const stagger =
        defeated
          ? 24 + Math.sin(clock * 8) * 3
          : hitFlashTitan > 0.1
            ? hitFlashTitan * 18
            : mode === 'clash'
              ? -8
              : 0;

      ctx.save();
      ctx.translate(x + stagger, y + bob);
      ctx.scale(scale, scale);
      if (defeated) ctx.globalAlpha = 0.52;

      // Ground shadow/energy ring
      ctx.fillStyle = 'rgba(168, 85, 247, 0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 62, 52, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting dark-amethyst cosmic ring behind Titan
      if (!defeated) {
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(clock * 0.6);
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Orbiting cosmic gems
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI / 2) * i;
          ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 58, Math.sin(a) * 58, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Massive armored legs
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-22, 16); ctx.lineTo(-30, 60); ctx.lineTo(-10, 60); ctx.lineTo(-4, 22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, 22); ctx.lineTo(14, 60); ctx.lineTo(34, 60); ctx.lineTo(24, 16);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Heavy obsidian-violet torso
      const tGrad = ctx.createLinearGradient(-34, -36, 36, 26);
      tGrad.addColorStop(0, hitFlashTitan > 0.25 ? '#f5d0fe' : '#4c1d95');
      tGrad.addColorStop(0.5, '#1e1b4b');
      tGrad.addColorStop(1, '#090717');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.moveTo(-36, -32);
      ctx.lineTo(36, -32);
      ctx.lineTo(30, 22);
      ctx.lineTo(-26, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Layered shoulder armor plates
      ctx.fillStyle = '#3b0764';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-46, -30); ctx.lineTo(-20, -44); ctx.lineTo(-14, -14); ctx.lineTo(-42, -8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(46, -30); ctx.lineTo(20, -44); ctx.lineTo(14, -14); ctx.lineTo(42, -8);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Chest crystal core
      ctx.fillStyle = defeated ? '#475569' : '#c084fc';
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(11, -6); ctx.lineTo(0, 12); ctx.lineTo(-11, -6);
      ctx.closePath(); ctx.fill();

      // Angular armored head + glowing eyes
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.moveTo(-16, -36); ctx.lineTo(-12, -56); ctx.lineTo(12, -56); ctx.lineTo(16, -36);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Crown crest
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-14, -56); ctx.lineTo(-8, -67); ctx.lineTo(0, -58); ctx.lineTo(8, -67); ctx.lineTo(14, -56);
      ctx.closePath(); ctx.fill();

      // Glowing eyes
      if (!defeated) {
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-10, -47, 7, 3.8);
        ctx.fillRect(2, -47, 7, 3.8);
        ctx.shadowBlur = 0;
      }

      // Cosmic Gauntlet (facing hero)
      ctx.save();
      ctx.translate(-34, -8);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(-24, -11, 28, 22, 6);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Gauntlet energy orb
      if (!defeated) {
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#e879f9';
        ctx.beginPath();
        ctx.arc(-20, 0, mode === 'clash' ? 11 + Math.sin(clock * 22) * 2 : 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();

      ctx.restore();
    }

    // ==================== 光束对波 / 射线特效 ====================
    function drawBeams() {
      const hy = height * 0.53;
      const startX = width * 0.28;
      const endX = width * 0.74;
      const midX = width * 0.51;

      if (mode === 'attack') {
        const p = clamp(modeTime / 0.9, 0, 1);
        const alpha = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;
        const beamH = (10 + Math.sin(clock * 38) * 3) * alpha;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 24;
        const g = ctx.createLinearGradient(0, hy - beamH, 0, hy + beamH);
        g.addColorStop(0, 'rgba(56,189,248,0)');
        g.addColorStop(0.5, '#e0f2fe');
        g.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g;
        ctx.fillRect(startX, hy - beamH * 1.4, (endX - startX) * clamp(p * 3.4, 0, 1), beamH * 2.8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(startX, hy - beamH * 0.42, (endX - startX) * clamp(p * 3.4, 0, 1), beamH * 0.84);
        ctx.restore();
      } else if (mode === 'clash') {
        const p = clamp(modeTime / 1.45, 0, 1);
        const alpha = p < 0.8 ? 1 : 1 - (p - 0.8) / 0.2;
        const sway = Math.sin(clock * 26) * 14 + (p > 0.45 ? (p - 0.45) * 200 : 0);
        const clashX = clamp(midX + sway, startX + 40, endX);
        const h1 = 15 + Math.sin(clock * 40) * 3;
        ctx.save();
        ctx.globalAlpha = alpha;
        // Hero cyan-gold beam
        ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 24;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(startX, hy - h1 * 0.8, clashX - startX, h1 * 1.6);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(startX, hy - h1 * 0.35, clashX - startX, h1 * 0.7);
        // Titan violet beam
        ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 24;
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(clashX, hy - h1 * 0.8, endX - clashX, h1 * 1.6);
        ctx.fillStyle = '#fae8ff';
        ctx.fillRect(clashX, hy - h1 * 0.32, endX - clashX, h1 * 0.64);
        // Clash core orb
        const r = 24 + Math.sin(clock * 48) * 6;
        const og = ctx.createRadialGradient(clashX, hy, 2, clashX, hy, r);
        og.addColorStop(0, '#ffffff');
        og.addColorStop(0.45, '#fde047');
        og.addColorStop(0.75, '#c084fc');
        og.addColorStop(1, 'rgba(192,132,252,0)');
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(clashX, hy, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (mode === 'ultimate') {
        const p = clamp(modeTime / 1.85, 0, 1);
        const alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        const bh = (28 + Math.sin(clock * 50) * 6) * alpha;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = '#fde047'; ctx.shadowBlur = 32;
        const ug = ctx.createLinearGradient(0, hy - bh, 0, hy + bh);
        ug.addColorStop(0, 'rgba(56,189,248,0)');
        ug.addColorStop(0.25, '#38bdf8');
        ug.addColorStop(0.5, '#ffffff');
        ug.addColorStop(0.75, '#fde047');
        ug.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = ug;
        ctx.fillRect(startX, hy - bh, width - startX, bh * 2);
        // Diagonal golden blade arc across Titan
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6 * alpha;
        ctx.beginPath();
        ctx.moveTo(endX - 58, hy + 56);
        ctx.lineTo(endX + 46, hy - 58);
        ctx.stroke();
        ctx.restore();
      } else if (mode === 'shield') {
        const p = clamp(modeTime / 0.9, 0, 1);
        const pulseX = lerp(endX - 24, startX + 32, clamp(p * 1.45, 0, 1));
        ctx.save();
        ctx.globalAlpha = clamp(1 - p * 0.75, 0, 1);
        ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 18;
        ctx.fillStyle = '#e879f9';
        ctx.beginPath(); ctx.arc(pulseX, hy, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(pulseX, hy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    function drawHUD() {
      // Top sleek glass HP bars
      heroHpDisplay = lerp(heroHpDisplay, heroHp, 0.12);
      titanHpDisplay = lerp(titanHpDisplay, titanHp, 0.1);

      const barW = Math.min(180, width * 0.34);
      const barH = 9;
      const topY = 12;

      // Hero bar (left)
      ctx.save();
      ctx.font = '800 10.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.textAlign = 'left';
      ctx.fillText(`⚡ ${opts.heroName}`, 12, topY + 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(12, topY + 11, barW, barH, 5); ctx.fill(); ctx.stroke();
      const hGrad = ctx.createLinearGradient(12, 0, 12 + barW, 0);
      hGrad.addColorStop(0, '#0ea5e9'); hGrad.addColorStop(1, '#34d399');
      ctx.fillStyle = hGrad;
      ctx.beginPath(); ctx.roundRect(13, topY + 12, Math.max(2, (barW - 2) * (heroHpDisplay / 100)), barH - 2, 4); ctx.fill();

      // Titan bar (right)
      ctx.fillStyle = '#e9d5ff';
      ctx.textAlign = 'right';
      ctx.fillText(`${opts.titanName} ${Math.round(titanHp)}%`, width - 12, topY + 6);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.beginPath(); ctx.roundRect(width - 12 - barW, topY + 11, barW, barH, 5); ctx.fill(); ctx.stroke();
      const tGrad = ctx.createLinearGradient(width - 12 - barW, 0, width - 12, 0);
      tGrad.addColorStop(0, '#f43f5e'); tGrad.addColorStop(1, '#a855f7');
      ctx.fillStyle = tGrad;
      const tFill = Math.max(0, (barW - 2) * (titanHpDisplay / 100));
      if (tFill > 0.5) {
        ctx.beginPath(); ctx.roundRect(width - 13 - tFill, topY + 12, tFill, barH - 2, 4); ctx.fill();
      }

      // Dramatic floating callout text
      if (calloutAlpha > 0.04 && lastCallout) {
        ctx.save();
        ctx.globalAlpha = clamp(calloutAlpha, 0, 1);
        ctx.font = '900 18px "PingFang SC", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = mode === 'ultimate' || mode === 'victory' ? '#f59e0b' : mode === 'shield' ? '#38bdf8' : '#7c3aed';
        ctx.shadowBlur = 16;
        ctx.fillStyle = mode === 'shield' ? '#bae6fd' : '#fef08a';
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
      flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
      hitFlashTitan = Math.max(0, hitFlashTitan - dt * 3.8);
      hitFlashHero = Math.max(0, hitFlashHero - dt * 3.2);
      calloutAlpha = Math.max(0, calloutAlpha - dt * 0.95);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Camera micro-shake on big impacts
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake * 1.5, (Math.random() - 0.5) * shake * 1.1);
      }

      drawBackdrop(dt);

      if (mode === 'clash' || mode === 'ultimate' || mode === 'victory') {
        drawSpeedLines(mode === 'ultimate' ? 1 : mode === 'victory' ? 0.45 : 0.68);
      }

      const unitScale = clamp(Math.min(width / 600, height / 186), 0.72, 1.15);
      const baseLineY = height * 0.6;
      drawHero(width * 0.22, baseLineY, unitScale);
      drawTitan(width * 0.78, baseLineY - 4, unitScale);
      drawBeams();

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
        ctx.beginPath();
        ctx.ellipse(w.x, w.y, w.r, w.r * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Crystal shards
      shards = shards.filter((s) => s.life > 0);
      for (const s of shards) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 260 * dt;
        s.rot += s.vr * dt;
        s.life -= dt;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.globalAlpha = clamp(s.life / s.maxLife, 0, 1);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(-s.w / 2, 0); ctx.lineTo(0, -s.h); ctx.lineTo(s.w / 2, 0); ctx.lineTo(0, s.h * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Sparks / plasma particles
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
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Screen impact flash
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
      trigger,
      setVitals(hHp, tHp) {
        heroHp = clamp(hHp, 0, 100);
        titanHp = clamp(tHp, 0, 100);
      },
      getState() {
        return { mode, heroHp, titanHp, width, height };
      },
      destroy() {
        destroyed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
      },
    };
  }

  const API = { createBattleFX };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.GZ_GRADE1_BATTLE = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
