export function esc(str: unknown): string {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const MODE_META: Record<string, { name: string; icon: string; sub: string }> = {
  mix: { name: '全科巅峰大乱斗', icon: '🔥', sub: '语数英轮流上场，直接冲刺封神' },
  cn: { name: '超能语文舱', icon: '🥟', sub: '新统编版语文（拼音·拼读·田字格·阅读）' },
  math: { name: '高能数学实验室', icon: '🚂', sub: '新人教版数学（7大原理动画·凑十·购物街）' },
  en: { name: '霓虹英语频道', icon: '🎧', sub: '广州《英语口语》（听力·对话·口语·书写）' },
};

export const RARITY_META: Record<string, { label: string; name: string; color: string }> = {
  R: { label: 'R', name: '精良', color: '#2563eb' },
  SR: { label: 'SR', name: '稀有', color: '#7c3aed' },
  SSR: { label: 'SSR', name: '超稀有', color: '#d97706' },
  UR: { label: 'UR', name: '传说极光', color: '#db2777' },
};

export const MATH_LAB_PRESETS = [
  { id: 'make10', label: '凑十笼', anim: { type: 'make10', a: 8, b: 5, need: 2, rest: 3, ans: 13 } },
  { id: 'break10', label: '破十法', anim: { type: 'break10', a: 14, b: 6, tenLeft: 4, ones: 4, ans: 8 } },
  { id: 'bonds', label: '分与合', anim: { type: 'bonds', total: 7, left: 3, right: 4, mode: 'split' } },
  { id: 'frog_line', label: '青蛙跳', anim: { type: 'frog_line', start: 4, delta: 5, end: 9, min: 0, max: 11 } },
  { id: 'abacus_carry', label: '满十进一', anim: { type: 'abacus_carry', tens: 2, ones: 8, addOnes: 4, carry: true, resultTens: 3, resultOnes: 2 } },
  { id: 'shape_demo', label: '图形特征', anim: { type: 'shape_demo', dim: '3d', shapeId: 'sphere', name: '球', feature: '圆滚滚没有平平的面', rollable: '往任何方向都能滚动！' } },
  { id: 'shop_change', label: '购物找零', anim: { type: 'shop_change', mode: 'change', itemName: '虾饺', emoji: '🥟', price: 6, pay: 10, change: 4 } },
];

export const starsText = (n: number): string =>
  Array.from({ length: 3 }, (_, i) => (i < n ? '⭐' : '☆')).join('');

export function sumStats(
  units: Array<{ id: string }>,
  unitStats: Record<string, { stars?: number }> | undefined
) {
  let earned = 0;
  let done = 0;
  for (const u of units) {
    const st = unitStats && unitStats[u.id];
    if (st && (st.stars || 0) > 0) {
      earned += st.stars || 0;
      done += 1;
    }
  }
  return { earned, done, total: units.length, maxStars: units.length * 3 };
}

export function createConfettiController() {
  const confettiCanvas = document.getElementById('confetti-canvas') as HTMLCanvasElement | null;
  const cctx = confettiCanvas ? confettiCanvas.getContext('2d') : null;
  let particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    g: number;
    s: number;
    c: string;
    r: number;
    vr: number;
    life: number;
  }> = [];
  let rafId = 0;

  function resizeCanvas() {
    if (!confettiCanvas) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function tick() {
    if (!cctx || !confettiCanvas) return;
    cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      p.r += p.vr;
      p.life -= 1;
      cctx.save();
      cctx.translate(p.x, p.y);
      cctx.rotate(p.r);
      cctx.globalAlpha = Math.max(0, p.life / 90);
      cctx.fillStyle = p.c;
      cctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.65);
      cctx.restore();
    }
    if (particles.length) rafId = requestAnimationFrame(tick);
    else rafId = 0;
  }

  function launch(count = 40, colorsOverride?: string[]) {
    if (!cctx || !confettiCanvas) return;
    const colors = colorsOverride || ['#38bdf8', '#fbbf24', '#10b981', '#a855f7', '#fb7185', '#fde047'];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: confettiCanvas.width * (0.15 + Math.random() * 0.7),
        y: -10 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 6,
        vy: 2 + Math.random() * 4.5,
        g: 0.12 + Math.random() * 0.08,
        s: 6 + Math.random() * 7,
        c: colors[i % colors.length],
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.25,
        life: 90 + Math.random() * 40,
      });
    }
    if (!rafId) tick();
  }

  return { launch };
}

export function spawnDanmaku(text: string, styleCls?: string) {
  let layer = document.getElementById('danmaku-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'danmaku-layer';
    layer.className = 'danmaku-layer';
    document.body.appendChild(layer);
  }
  const el = document.createElement('div');
  el.className = `danmaku-item ${styleCls || ''}`;
  el.textContent = text;
  const topPct = 10 + Math.floor(Math.random() * 4) * 14;
  el.style.top = `${topPct}%`;
  layer.appendChild(el);
  window.setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 2400);
}
