import type { BattleTheme } from '../types/index.ts';

export interface BattleReportData {
  source: 'quiz' | 'arcade';
  themeId: BattleTheme;
  title: string;
  subtitle: string;
  tier: string;
  tierLabel: string;
  accuracy: number;
  correct: number;
  total: number;
  maxCombo: number;
  starsEarned: number;
  coinsEarned: number;
  score?: number;
  unitLabel?: string;
  timestamp?: string;
}

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", "JetBrains Mono", system-ui, sans-serif';
const MONO_STACK = '"JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace';

function drawChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number
) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawCornerReticles(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  // TL
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // TR
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // BR
  ctx.moveTo(x + w, y + h - len);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - len, y + h);
  // BL
  ctx.moveTo(x + len, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawGargantuaEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  // Accretion outer glow
  const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 2.2);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.35)');
  glow.addColorStop(0.55, 'rgba(217, 119, 6, 0.14)');
  glow.addColorStop(1, 'rgba(4, 6, 10, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Upper & lower gravitational lensing photon arcs
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.08, Math.PI * 1.04, Math.PI * 1.96);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.05, Math.PI * 0.06, Math.PI * 0.94);
  ctx.stroke();

  // Horizontal accretion disk
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  const diskGrad = ctx.createLinearGradient(-r * 2.1, 0, r * 2.1, 0);
  diskGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
  diskGrad.addColorStop(0.25, '#F59E0B');
  diskGrad.addColorStop(0.5, '#FEF3C7');
  diskGrad.addColorStop(0.75, '#D97706');
  diskGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.strokeStyle = diskGrad;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 2.1, r * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Event horizon pitch-black core
  ctx.fillStyle = '#020408';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function generateBattleReportPoster(
  report: BattleReportData,
  targetCanvas?: HTMLCanvasElement
): string {
  const W = 900;
  const H = 1200;
  const canvas = targetCanvas || document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const isSpace = report.themeId === 'titan';
  const bgMain = isSpace ? '#04060A' : '#080B0F';
  const panelBg = isSpace ? '#0A0E16' : '#10151C';
  const panelBorder = isSpace ? 'rgba(245, 158, 11, 0.42)' : 'rgba(16, 185, 129, 0.38)';
  const accent = '#F59E0B';
  const secondary = isSpace ? '#FDE68A' : '#10B981';
  const textMain = '#F1F5F9';
  const textMuted = '#94A3B8';

  // Background
  ctx.fillStyle = bgMain;
  ctx.fillRect(0, 0, W, H);

  // Subtle 1px tactical grid
  ctx.strokeStyle = isSpace ? 'rgba(245, 158, 11, 0.06)' : 'rgba(16, 185, 129, 0.07)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= W; gx += 45) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy <= H; gy += 45) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Outer tactical frame
  drawCornerReticles(ctx, 36, 36, W - 72, H - 72, 28, accent);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Header classification strip
  const ts = report.timestamp || new Date().toISOString().slice(0, 16).replace('T', ' ');
  ctx.fillStyle = secondary;
  ctx.font = `700 18px ${MONO_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    isSpace ? 'ENDURANCE // GARGANTUA TELEMETRY LOG' : 'DELTA COMMAND // AFTER-ACTION REPORT',
    76,
    92
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = textMuted;
  ctx.fillText(ts, W - 76, 92);

  // Divider line
  ctx.strokeStyle = panelBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(76, 112);
  ctx.lineTo(W - 76, 112);
  ctx.stroke();

  // Main Title
  ctx.textAlign = 'left';
  ctx.fillStyle = textMain;
  ctx.font = `900 42px ${FONT_STACK}`;
  ctx.fillText(isSpace ? '星际穿越 · 航行日志' : '三角洲 · 战报档案', 76, 174);

  ctx.fillStyle = accent;
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText(`${report.title}  |  ${report.subtitle}`, 76, 214);

  // Center Hero Telemetry Visual (Black Hole or Tactical Accuracy Ring)
  const centerY = 430;
  if (isSpace) {
    drawGargantuaEmblem(ctx, W / 2, centerY - 20, 74);
  } else {
    // Tactical Radar Rings
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
    ctx.lineWidth = 1.5;
    for (const r of [64, 108, 148]) {
      ctx.beginPath();
      ctx.arc(W / 2, centerY, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(W / 2 - 165, centerY);
    ctx.lineTo(W / 2 + 165, centerY);
    ctx.moveTo(W / 2, centerY - 165);
    ctx.lineTo(W / 2, centerY + 165);
    ctx.stroke();
    ctx.restore();
  }

  // Accuracy Arc around center
  const arcR = 136;
  const startA = -Math.PI / 2;
  const pct = Math.max(0, Math.min(100, report.accuracy)) / 100;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(W / 2, centerY, arcR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = secondary;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(W / 2, centerY, arcR, startA, startA + Math.PI * 2 * pct);
  ctx.stroke();

  // Tier Badge inside/below center
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `900 76px ${MONO_STACK}`;
  ctx.fillText(report.tier, W / 2, isSpace ? centerY + 110 : centerY + 16);

  ctx.fillStyle = textMain;
  ctx.font = `800 24px ${FONT_STACK}`;
  ctx.fillText(`${report.tierLabel} · 正确率 ${report.accuracy}%`, W / 2, centerY + 178);

  // 4-Metric Chamfered Grid
  const metrics = [
    { label: '命中 / 总题数', value: `${report.correct} / ${report.total}` },
    { label: '最高连击 COMBO', value: `${report.maxCombo}x` },
    { label: report.source === 'arcade' ? '街机总得分' : '获得星数', value: report.source === 'arcade' ? `${report.score ?? 0}` : `+${report.starsEarned}` },
    { label: '闯关币补给', value: `+${report.coinsEarned}` },
  ];

  const cardW = 356;
  const cardH = 134;
  const gapX = 36;
  const gapY = 26;
  const startX = (W - (cardW * 2 + gapX)) / 2;
  const startY = 664;

  metrics.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    ctx.fillStyle = panelBg;
    drawChamferRect(ctx, x, y, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = panelBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = textMuted;
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(m.label, x + 24, y + 42);

    ctx.fillStyle = idx === 3 ? accent : textMain;
    ctx.font = `900 44px ${MONO_STACK}`;
    ctx.fillText(m.value, x + 24, y + 102);
  });

  // Unit & Curriculum Integrity Box
  const barY = 980;
  ctx.fillStyle = panelBg;
  drawChamferRect(ctx, startX, barY, cardW * 2 + gapX, 92, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = secondary;
  ctx.font = `700 16px ${MONO_STACK}`;
  ctx.fillText('CURRICULUM TELEMETRY // GRADE 1 GUANGZHOU', startX + 24, barY + 34);
  ctx.fillStyle = textMain;
  ctx.font = `800 22px ${FONT_STACK}`;
  ctx.fillText(
    `${report.unitLabel || '一年级核心单元'}  ·  先原理后方法  ·  战果已核验`,
    startX + 24,
    barY + 68
  );

  // Footer signature + geometric checksum block
  ctx.textAlign = 'left';
  ctx.fillStyle = textMuted;
  ctx.font = `700 16px ${MONO_STACK}`;
  ctx.fillText('YANGCHENG COMMAND TERMINAL v7', 76, H - 78);

  // Small crisp checksum matrix on bottom right
  const matX = W - 154;
  const matY = H - 108;
  const seedNum = (report.correct * 31 + report.accuracy * 17 + (report.score || 13)) | 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const bit = ((seedNum >> ((r * 8 + c) % 16)) ^ (r + c)) & 1;
      ctx.fillStyle = bit ? accent : 'rgba(148, 163, 184, 0.2)';
      ctx.fillRect(matX + c * 9, matY + r * 9, 6, 6);
    }
  }

  return canvas.toDataURL('image/png');
}
