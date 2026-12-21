/**
 * 《羊城超能特训营 · 知识大乱斗》v5 专项互动组件模块
 * - 田字格 / 四线三格 HTML5 Canvas 手写临摹（支持撤销/重写/范字开关/墨迹检测）
 * - 语文声母 + 韵母 + 声调拼读动画工坊
 * - 数学 7 大动态原理动画演示器（凑十笼/破十法/分与合/青蛙跳数轴/满十进一/图形特征/购物找零）
 * - 英语口语跟读器（Web SpeechRecognition 模糊匹配 + 无麦克风/离线优雅降级）
 */
(function (root) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== 1. Canvas 手写临摹引擎（田字格 / 四线三格） ====================
  function createCanvasTracer(canvas, options) {
    if (!canvas) return null;
    const opts = Object.assign(
      {
        mode: 'tianzige', // 'tianzige' | 'fourline'
        guide: '日',
        showGuide: true,
        strokeColor: '#2b2118',
        lineWidth: 10,
        minPoints: 26,
        minCoverage: 0.008,
        onChange: null,
      },
      options || {}
    );

    const ctx = canvas.getContext('2d');
    const inkCanvas = document.createElement('canvas');
    const inkCtx = inkCanvas.getContext('2d');
    let dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    let cssW = 280;
    let cssH = opts.mode === 'fourline' ? 180 : 260;

    let strokes = []; // Array<Array<{x, y}>>
    let currentStroke = null;
    let showGuide = Boolean(opts.showGuide);
    let guide = String(opts.guide || '');
    let mode = opts.mode;

    function measure() {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(200, Math.round(rect.width || (mode === 'fourline' ? 320 : 260)));
      cssH = Math.max(140, Math.round(rect.height || (mode === 'fourline' ? 176 : 260)));
      dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      inkCanvas.width = canvas.width;
      inkCanvas.height = canvas.height;
    }

    function drawTianzigeGrid(targetCtx, w, h) {
      targetCtx.save();
      targetCtx.fillStyle = '#fffdf8';
      targetCtx.fillRect(0, 0, w, h);

      const pad = 10;
      const bw = w - pad * 2;
      const bh = h - pad * 2;

      // Dashed cross lines (米/田字格参考线)
      targetCtx.strokeStyle = 'rgba(229, 83, 75, 0.45)';
      targetCtx.lineWidth = 1.6;
      targetCtx.setLineDash([7, 6]);
      targetCtx.beginPath();
      targetCtx.moveTo(pad, h / 2);
      targetCtx.lineTo(w - pad, h / 2);
      targetCtx.moveTo(w / 2, pad);
      targetCtx.lineTo(w / 2, h - pad);
      targetCtx.stroke();

      // Subtle diagonal guides
      targetCtx.strokeStyle = 'rgba(229, 83, 75, 0.18)';
      targetCtx.lineWidth = 1.1;
      targetCtx.setLineDash([5, 7]);
      targetCtx.beginPath();
      targetCtx.moveTo(pad, pad);
      targetCtx.lineTo(w - pad, h - pad);
      targetCtx.moveTo(w - pad, pad);
      targetCtx.lineTo(pad, h - pad);
      targetCtx.stroke();

      // Solid outer frame
      targetCtx.setLineDash([]);
      targetCtx.strokeStyle = '#e5534b';
      targetCtx.lineWidth = 3;
      targetCtx.strokeRect(pad, pad, bw, bh);

      if (showGuide && guide) {
        targetCtx.fillStyle = 'rgba(43, 33, 24, 0.16)';
        const fs = Math.round(Math.min(bw, bh) * 0.72);
        targetCtx.font = `700 ${fs}px "Kaiti SC", "STKaiti", "KaiTi", "PingFang SC", "Noto Sans SC", serif`;
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'middle';
        targetCtx.fillText(guide, w / 2, h / 2 + fs * 0.03);
      }
      targetCtx.restore();
    }

    function drawFourlineGrid(targetCtx, w, h) {
      targetCtx.save();
      targetCtx.fillStyle = '#fdfeff';
      targetCtx.fillRect(0, 0, w, h);

      const padX = 12;
      const top = Math.round(h * 0.16);
      const mid = Math.round(h * 0.42);
      const base = Math.round(h * 0.68);
      const bot = Math.round(h * 0.88);

      // Soft tint in middle x-height band
      targetCtx.fillStyle = 'rgba(44, 123, 229, 0.05)';
      targetCtx.fillRect(padX, mid, w - padX * 2, base - mid);

      // Top line (blue)
      targetCtx.strokeStyle = '#2c7be5';
      targetCtx.lineWidth = 2.2;
      targetCtx.beginPath();
      targetCtx.moveTo(padX, top);
      targetCtx.lineTo(w - padX, top);
      targetCtx.stroke();

      // Midline (dashed orange/red)
      targetCtx.strokeStyle = '#f28b50';
      targetCtx.lineWidth = 1.8;
      targetCtx.setLineDash([8, 6]);
      targetCtx.beginPath();
      targetCtx.moveTo(padX, mid);
      targetCtx.lineTo(w - padX, mid);
      targetCtx.stroke();

      // Baseline (solid red)
      targetCtx.setLineDash([]);
      targetCtx.strokeStyle = '#e5534b';
      targetCtx.lineWidth = 2.6;
      targetCtx.beginPath();
      targetCtx.moveTo(padX, base);
      targetCtx.lineTo(w - padX, base);
      targetCtx.stroke();

      // Descender line (blue)
      targetCtx.strokeStyle = '#2c7be5';
      targetCtx.lineWidth = 2;
      targetCtx.beginPath();
      targetCtx.moveTo(padX, bot);
      targetCtx.lineTo(w - padX, bot);
      targetCtx.stroke();

      if (showGuide && guide) {
        const len = guide.length;
        const maxH = base - top;
        const fs = Math.min(Math.round(maxH * 1.24), Math.round((w - 36) / Math.max(1.2, len * 0.62)));
        targetCtx.fillStyle = 'rgba(31, 100, 199, 0.2)';
        targetCtx.font = `700 ${fs}px "Nunito", "Comic Sans MS", "Arial Rounded MT Bold", "Helvetica Neue", system-ui, sans-serif`;
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'alphabetic';
        targetCtx.fillText(guide, w / 2, base);
      }
      targetCtx.restore();
    }

    function drawStrokesTo(targetCtx, list) {
      targetCtx.save();
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';
      targetCtx.strokeStyle = opts.strokeColor;
      targetCtx.lineWidth = opts.lineWidth;
      for (const stroke of list) {
        if (!stroke || !stroke.length) continue;
        targetCtx.beginPath();
        targetCtx.moveTo(stroke[0].x, stroke[0].y);
        if (stroke.length === 1) {
          targetCtx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
        } else {
          for (let i = 1; i < stroke.length; i++) {
            const prev = stroke[i - 1];
            const cur = stroke[i];
            const mx = (prev.x + cur.x) / 2;
            const my = (prev.y + cur.y) / 2;
            targetCtx.quadraticCurveTo(prev.x, prev.y, mx, my);
          }
          const last = stroke[stroke.length - 1];
          targetCtx.lineTo(last.x, last.y);
        }
        targetCtx.stroke();
      }
      targetCtx.restore();
    }

    function renderAll() {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (mode === 'fourline') drawFourlineGrid(ctx, cssW, cssH);
      else drawTianzigeGrid(ctx, cssW, cssH);
      drawStrokesTo(ctx, strokes);
      ctx.restore();

      inkCtx.save();
      inkCtx.setTransform(1, 0, 0, 1, 0, 0);
      inkCtx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
      inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStrokesTo(inkCtx, strokes);
      inkCtx.restore();
    }

    function getInkStats() {
      let points = 0;
      let dist = 0;
      for (const s of strokes) {
        points += s.length;
        for (let i = 1; i < s.length; i++) {
          const dx = s[i].x - s[i - 1].x;
          const dy = s[i].y - s[i - 1].y;
          dist += Math.sqrt(dx * dx + dy * dy);
        }
      }
      let inkPixels = 0;
      let totalSampled = 1;
      try {
        const w = inkCanvas.width;
        const h = inkCanvas.height;
        const img = inkCtx.getImageData(0, 0, w, h).data;
        const step = 4; // sample every 4th pixel for speed
        let sampled = 0;
        let filled = 0;
        for (let i = 3; i < img.length; i += 4 * step) {
          sampled += 1;
          if (img[i] > 40) filled += 1;
        }
        inkPixels = filled * step;
        totalSampled = Math.max(1, sampled * step);
      } catch (_e) {
        inkPixels = Math.round(dist * opts.lineWidth * 0.6);
        totalSampled = Math.max(1, cssW * cssH);
      }
      const coverage = inkPixels / totalSampled;
      const hasEnoughInk = strokes.length >= 1 && (coverage >= opts.minCoverage || (dist >= 42 && points >= 8));
      return {
        strokeCount: strokes.length,
        points,
        distance: Math.round(dist),
        inkPixels,
        coverage,
        hasEnoughInk,
      };
    }

    function notify() {
      if (typeof opts.onChange === 'function') opts.onChange(getInkStats());
    }

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.max(4, Math.min(rect.width - 4, e.clientX - rect.left)),
        y: Math.max(4, Math.min(rect.height - 4, e.clientY - rect.top)),
      };
    }

    function onPointerDown(e) {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (_err) {}
      currentStroke = [getPoint(e)];
      strokes.push(currentStroke);
      renderAll();
      notify();
    }

    function onPointerMove(e) {
      if (!currentStroke) return;
      e.preventDefault();
      const pt = getPoint(e);
      const last = currentStroke[currentStroke.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
        currentStroke.push(pt);
        renderAll();
      }
    }

    function onPointerUp(e) {
      if (!currentStroke) return;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_err) {}
      currentStroke = null;
      renderAll();
      notify();
    }

    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerUp);

    measure();
    renderAll();
    notify();

    return {
      clear() {
        strokes = [];
        currentStroke = null;
        renderAll();
        notify();
      },
      undo() {
        if (strokes.length) {
          strokes.pop();
          renderAll();
          notify();
        }
      },
      setGuide(nextGuide, nextMode) {
        guide = String(nextGuide || '');
        if (nextMode) mode = nextMode;
        strokes = [];
        currentStroke = null;
        measure();
        renderAll();
        notify();
      },
      toggleGuide() {
        showGuide = !showGuide;
        renderAll();
        return showGuide;
      },
      resize() {
        measure();
        renderAll();
      },
      getStats: getInkStats,
      destroy() {
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('pointerleave', onPointerUp);
      },
    };
  }

  // ==================== 2. 英语口语模糊评分（适合一年级） ====================
  function normalizeEn(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/-/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  function scoreSpokenEn(target, transcript) {
    const t = normalizeEn(target);
    const s = normalizeEn(transcript);
    if (!t || !s) return { pass: false, score: 0 };
    if (s === t || s.includes(t)) return { pass: true, score: 1 };
    const tWords = t.split(' ').filter(Boolean);
    const sWords = s.split(' ').filter(Boolean);
    let hits = 0;
    for (const tw of tWords) {
      if (sWords.some((sw) => sw === tw || (tw.length >= 3 && levenshtein(sw, tw) <= 1))) {
        hits += 1;
      }
    }
    const wordRatio = tWords.length ? hits / tWords.length : 0;
    const maxLen = Math.max(t.length, s.length);
    const charSim = 1 - levenshtein(t, s) / maxLen;
    const score = Math.max(wordRatio, charSim);
    return { pass: score >= 0.55, score: Number(score.toFixed(2)) };
  }

  function isSpeechRecognitionSupported() {
    return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  // ==================== 3. 语文拼读动画舞台 HTML ====================
  function renderBlendStageHtml(blend, state) {
    const st = state || {};
    const tappedInit = Boolean(st.tappedInit);
    const tappedFinal = Boolean(st.tappedFinal);
    const collided = Boolean(st.collided);
    const showResult = Boolean(st.showResult); // true in standalone drill or after answering

    const initTile = blend.initial
      ? `<button type="button" class="blend-tile initial ${tappedInit ? 'tapped' : ''} ${collided ? 'collide-left' : ''}" data-action="blend-tap" data-part="initial">
          <span class="tile-role">声母</span>
          <span class="tile-glyph">${esc(blend.initial)}</span>
        </button>`
      : `<div class="blend-tile zero">
          <span class="tile-role">零声母</span>
          <span class="tile-glyph">∅</span>
        </div>`;

    const midTile = blend.medial
      ? `<button type="button" class="blend-tile medial ${collided ? 'collide-mid' : ''}" data-action="blend-tap" data-part="medial">
           <span class="tile-role">介母</span>
           <span class="tile-glyph">${esc(blend.medial)}</span>
         </button>
         <span class="blend-plus">+</span>`
      : '';

    const finalTile = `<button type="button" class="blend-tile final ${tappedFinal ? 'tapped' : ''} ${collided ? 'collide-right' : ''}" data-action="blend-tap" data-part="final">
        <span class="tile-role">韵母+声调</span>
        <span class="tile-glyph">${esc(blend.toneFinal)}</span>
      </button>`;

    const resultBadge = collided
      ? `<div class="blend-burst">
          <span class="burst-sparkles" aria-hidden="true">✨⭐✨</span>
          <span class="burst-syllable">${showResult ? esc(blend.syllable) : esc(blend.syllable)}</span>
          ${showResult ? `<span class="burst-word">${blend.emoji || ''} ${esc(blend.char)}（${esc(blend.word)}）</span>` : `<span class="burst-word">听发音，选出正确的汉字/词语！</span>`}
        </div>`
      : '';

    return `
      <div class="blend-stage ${collided ? 'merged' : ''}">
        <div class="blend-track">
          ${initTile}
          <span class="blend-plus">+</span>
          ${midTile}
          ${finalTile}
        </div>
        ${resultBadge}
        <div class="blend-actions">
          <button type="button" class="btn-blend-go" data-action="blend-collide">
            ${collided ? '🔁 再拼一次！' : '💥 拼一拼！'}
          </button>
        </div>
        <div class="blend-tip">💡 ${esc(blend.tip || '前音轻短后音重，两音相连猛一碰！')}</div>
      </div>
    `;
  }

  // ==================== 4. 数学 7 大动态原理动画演示器 ====================
  function stepPillsHtml(totalSteps, curStep) {
    return Array.from({ length: totalSteps }, (_, i) => {
      const label = `第${i + 1}步`;
      return `<button type="button" class="anim-step-pill ${curStep === i ? 'active' : ''}" data-action="anim-step" data-step="${i}">${label}</button>`;
    }).join('');
  }

  function renderMake10Anim(a, step, hideAnswer) {
    const s = Math.max(0, Math.min(2, step));
    const need = a.need;
    const rest = a.rest;
    const ansText = hideAnswer && s < 2 ? '?' : s === 2 ? (hideAnswer ? '?' : a.ans) : '?';

    // Build 10-slot steamer
    let steamerSlots = '';
    for (let i = 0; i < 10; i++) {
      if (i < a.a) steamerSlots += `<span class="ma-slot a">🥟</span>`;
      else if (s >= 1 && i < a.a + need) steamerSlots += `<span class="ma-slot b fly-in">🍓</span>`;
      else steamerSlots += `<span class="ma-slot empty"></span>`;
    }
    const rightCount = s === 0 ? a.b : rest;
    const flyCount = s === 0 ? need : 0;
    let rightDots = '';
    for (let i = 0; i < flyCount; i++) {
      rightDots += `<span class="ma-dot split-hi">🍓</span>`;
    }
    for (let i = 0; i < (s === 0 ? rest : rest); i++) {
      rightDots += `<span class="ma-dot rest-dot">🍓</span>`;
    }

    const captions = [
      `① 先拆小数：把 <b>${a.b}</b> 分成 <b>${need}</b> 和 <b>${rest}</b>（${a.a} 还差 ${need} 满十）`,
      `② 飞进蒸笼：<b>${need}</b> 颗草莓飞进左边凑成黄金 <b>10</b>！`,
      `③ 合起来：<b>10 + ${rest} = ${hideAnswer ? '?' : a.ans}</b>`,
    ];

    return `
      <div class="ma-scene ma-make10 step-${s}">
        <div class="ma-equation">
          <span>${a.a} + ${a.b}</span>
          ${s >= 1 ? `<span class="ma-eq-arrow">→</span><span class="ma-eq-hi">10 + ${rest}</span>` : ''}
          <span class="ma-eq-arrow">=</span>
          <span class="ma-eq-ans">${ansText}</span>
        </div>
        <div class="ma-make10-row">
          <div class="ma-steamer ${s >= 1 ? 'glow' : ''}">${steamerSlots}<div class="ma-box-lbl">${s >= 1 ? '满 10 笼 ✨' : `${a.a} 个`}</div></div>
          <div class="ma-fly-bridge ${s >= 1 ? 'flying' : ''}">${s === 1 ? '⬅ 飞入 ' + need + ' 个！' : s === 2 ? '✨ 凑满十!' : `分出 ${need}`}</div>
          <div class="ma-right-plate">${rightDots || '<span class="ma-empty-txt">全飞走啦</span>'}<div class="ma-box-lbl">剩 ${s >= 1 ? rest : rightCount} 个</div></div>
        </div>
        <div class="ma-caption">${captions[s]}</div>
      </div>
    `;
  }

  function renderBreak10Anim(a, step, hideAnswer) {
    const s = Math.max(0, Math.min(2, step));
    const isBorrow = a.a > 10;
    const bundleCount = isBorrow ? 10 : a.a;
    const extraCount = isBorrow ? a.a - 10 : 0;
    const leftFromTen = Math.max(0, bundleCount - a.b);

    let bundleDots = '';
    for (let i = 0; i < bundleCount; i++) {
      const removed = s >= 1 && i >= leftFromTen;
      bundleDots += `<span class="ma-bun ${removed ? 'popped' : ''}">🥟</span>`;
    }
    let extraDots = '';
    for (let i = 0; i < extraCount; i++) {
      extraDots += `<span class="ma-bun extra ${s === 2 ? 'merge-glow' : ''}">🍓</span>`;
    }

    const ansVal = hideAnswer ? '?' : a.ans;
    const captions = isBorrow
      ? [
          `① 拆开大数：<b>${a.a}</b> 分成一整笼 <b>10</b> 和散落的 <b>${extraCount}</b>`,
          `② 划掉减数：从 <b>10</b> 笼里拿走 <b>${a.b}</b> 个，笼里剩 <b>${leftFromTen}</b> 个`,
          `③ 合起来：<b>${leftFromTen} + ${extraCount} = ${ansVal}</b>`,
        ]
      : [
          `① 一共有 <b>${a.a}</b> 个热腾腾的虾饺`,
          `② 吃掉 <b>${a.b}</b> 个（弹走变暗！）`,
          `③ 数一数还剩：<b>${ansVal}</b> 个`,
        ];

    return `
      <div class="ma-scene ma-break10 step-${s}">
        <div class="ma-equation">
          <span>${a.a} - ${a.b}</span>
          ${isBorrow && s >= 1 ? `<span class="ma-eq-arrow">→</span><span class="ma-eq-hi">${leftFromTen} + ${extraCount}</span>` : ''}
          <span class="ma-eq-arrow">=</span>
          <span class="ma-eq-ans">${ansVal}</span>
        </div>
        <div class="ma-break-row">
          <div class="ma-bundle ${s === 1 ? 'cutting' : ''}">
            <div class="ma-bun-grid">${bundleDots}</div>
            <div class="ma-box-lbl">${isBorrow ? (s >= 1 ? `10-${a.b}=${leftFromTen}` : '10 个一笼') : `总数 ${a.a}`}</div>
          </div>
          ${extraCount > 0 ? `<div class="ma-plus-sign">+</div><div class="ma-extra-box"><div class="ma-bun-grid">${extraDots}</div><div class="ma-box-lbl">另 ${extraCount} 个</div></div>` : ''}
        </div>
        <div class="ma-caption">${captions[s]}</div>
      </div>
    `;
  }

  function renderBondsAnim(a, step, hideAnswer) {
    const s = Math.max(0, Math.min(2, step));
    const isJoin = a.mode === 'join';
    const showRight = s >= 1 || !hideAnswer;
    const leftDots = Array.from({ length: a.left }, () => `<span class="ma-bond-dot left">🥟</span>`).join('');
    const rightDots = Array.from({ length: a.right }, () => `<span class="ma-bond-dot right ${s >= 1 ? 'slid' : ''}">🍓</span>`).join('');
    const ansVal = hideAnswer ? '?' : (isJoin ? a.total : a.right);

    const captions = isJoin
      ? [
          `① 左盘 <b>${a.left}</b> 个，右盘 <b>${a.right}</b> 个`,
          `② 两个篮子往中间滑到一起！`,
          `③ 合起来一共有 <b>${ansVal}</b> 个`,
        ]
      : [
          `① 篮子里一共装着 <b>${a.total}</b> 个点心`,
          `② 左边分出 <b>${a.left}</b> 个，剩下的滑到右边！`,
          `③ 右边刚好分到 <b>${ansVal}</b> 个`,
        ];

    return `
      <div class="ma-scene ma-bonds step-${s}">
        <div class="ma-bond-tree">
          <div class="ma-node top">${isJoin && s < 2 && hideAnswer ? '?' : a.total}</div>
          <div class="ma-branches"><span>↙</span><span>↘</span></div>
          <div class="ma-bond-baskets">
            <div class="ma-basket"><div class="ma-basket-dots">${leftDots}</div><div class="ma-box-lbl">${a.left}</div></div>
            <div class="ma-basket ${s >= 1 ? 'active' : ''}"><div class="ma-basket-dots">${showRight ? rightDots : '<span class="ma-q-mark">?</span>'}</div><div class="ma-box-lbl">${!isJoin && hideAnswer && s < 2 ? '?' : a.right}</div></div>
          </div>
        </div>
        <div class="ma-caption">${captions[s]}</div>
      </div>
    `;
  }

  function renderFrogLineAnim(a, step, hideAnswer) {
    const s = Math.max(0, Math.min(2, step));
    const min = a.min != null ? a.min : 0;
    const max = a.max != null ? a.max : Math.max(10, a.start, a.end);
    const totalSpan = Math.max(1, max - min);
    const hopCount = Math.abs(a.delta);
    const dir = a.delta >= 0 ? 1 : -1;

    const curPos = s === 0 ? a.start : s === 1 ? a.start + dir * Math.max(1, Math.floor(hopCount / 2)) : a.end;
    const displayEnd = hideAnswer && s < 2 ? '?' : hideAnswer ? '?' : a.end;

    const svgW = 320;
    const svgH = 98;
    const padX = 24;
    const lineY = 70;
    const xOf = (n) => padX + ((n - min) / totalSpan) * (svgW - padX * 2);

    let ticks = '';
    const tickStep = totalSpan > 12 ? 2 : 1;
    for (let n = min; n <= max; n++) {
      const x = xOf(n);
      const isMajor = n === a.start || (n === a.end && (!hideAnswer || s < 2)) || (n - min) % tickStep === 0;
      ticks += `<line x1="${x.toFixed(1)}" y1="${lineY - (isMajor ? 7 : 4)}" x2="${x.toFixed(1)}" y2="${lineY + (isMajor ? 7 : 4)}" stroke="#8d6e63" stroke-width="${isMajor ? 2.2 : 1.2}"/>`;
      if (isMajor && !(hideAnswer && n === a.end && n !== a.start)) {
        ticks += `<text x="${x.toFixed(1)}" y="${lineY + 21}" text-anchor="middle" font-size="11" font-weight="800" fill="#5e4730">${n}</text>`;
      }
    }

    let arcs = '';
    const shownHops = s === 0 ? 0 : s === 1 ? Math.max(1, Math.floor(hopCount / 2)) : hopCount;
    for (let h = 0; h < shownHops; h++) {
      const p1 = a.start + dir * h;
      const p2 = p1 + dir;
      const x1 = xOf(p1);
      const x2 = xOf(p2);
      const cx = (x1 + x2) / 2;
      const cy = lineY - Math.max(18, Math.min(34, Math.abs(x2 - x1) * 0.9));
      arcs += `<path d="M ${x1.toFixed(1)} ${lineY - 4} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${lineY - 4}" fill="none" stroke="${dir > 0 ? '#1e9e75' : '#e5534b'}" stroke-width="2.6" stroke-dasharray="4 3"/>`;
    }

    const frogX = xOf(Math.max(min, Math.min(max, hideAnswer && s === 2 ? a.start + dir * Math.max(1, hopCount - 1) : curPos)));
    const captions = [
      `① 小青蛙站在数字 <b>${a.start}</b> 上`,
      `② 准备向<b>${dir > 0 ? '右（变大）' : '左（变小）'}</b>跳 <b>${hopCount}</b> 下！`,
      `③ 跳完 ${hopCount} 下，稳稳落在 <b>${displayEnd}</b>！`,
    ];

    return `
      <div class="ma-scene ma-frog step-${s}">
        <div class="ma-equation">
          <span>${a.start} ${dir > 0 ? '+' : '-'} ${hopCount}</span>
          <span class="ma-eq-arrow">=</span>
          <span class="ma-eq-ans">${displayEnd}</span>
        </div>
        <svg viewBox="0 0 ${svgW} ${svgH}" class="frog-svg" aria-label="青蛙跳数轴动画">
          <line x1="${padX}" y1="${lineY}" x2="${svgW - padX}" y2="${lineY}" stroke="#8d6e63" stroke-width="3" stroke-linecap="round"/>
          ${ticks}
          ${arcs}
          <g class="frog-jumper" transform="translate(${frogX.toFixed(1)}, ${lineY - 18})">
            <text x="0" y="0" text-anchor="middle" font-size="24">🐸</text>
          </g>
        </svg>
        <div class="ma-caption">${captions[s]}</div>
      </div>
    `;
  }

  function renderAbacusCarryAnim(a, step, hideAnswer) {
    const s = Math.max(0, Math.min(2, step));
    const isCarry = Boolean(a.carry);
    const addT = Number(a.addTens) || 0;
    const addO = Number(a.addOnes) || 0;
    const showTens = (isCarry || addT > 0)
      ? (s >= 2 ? a.resultTens : (s === 1 && !isCarry ? a.tens + addT : a.tens))
      : a.tens;
    const showOnes = (isCarry || addO > 0)
      ? (s === 0 ? a.ones : s === 1 ? Math.min(10, a.ones + addO) : a.resultOnes)
      : a.ones;

    const tensBeads = Array.from({ length: Math.min(9, showTens) }, (_, i) =>
      `<span class="ma-bead tens ${(isCarry && s === 2 && i === showTens - 1) ? 'pop-gold' : ''}"></span>`
    ).join('');
    const onesBeads = Array.from({ length: Math.min(10, showOnes) }, () =>
      `<span class="ma-bead ones ${(isCarry && s === 1) ? 'glow-gold' : ''}"></span>`
    ).join('');

    const ansDisplay = hideAnswer && s < 2 ? '?' : hideAnswer ? '?' : `${a.resultTens != null ? a.resultTens : a.tens}${a.resultOnes != null ? a.resultOnes : a.ones}`;
    const captions = isCarry
      ? [
          `① 起始数位：十位 <b>${a.tens}</b> 颗，个位 <b>${a.ones}</b> 颗${addT > 0 ? `（待加 ${addT} 个十和 ${addO} 个一）` : ''}`,
          `② 个位先加 <b>${addO}</b> 颗 → ${a.ones + addO} 颗，满 <b>10</b> 闪金光准备进位！`,
          `③ 满十进一！${addT > 0 ? `十位 ${a.tens}+${addT}+1=${a.resultTens}，` : ''}得 <b>${ansDisplay}</b>`,
        ]
      : addT > 0
        ? [
            `① 起始数位：十位 <b>${a.tens}</b> 颗，个位 <b>${a.ones}</b> 颗（加 <b>${addT * 10 + addO}</b>）`,
            `② 十位加 <b>${addT}</b> 颗，个位加 <b>${addO}</b> 颗（同数位对齐！）`,
            `③ 合起来：十位 <b>${a.resultTens}</b>、个位 <b>${a.resultOnes}</b> → <b>${ansDisplay}</b>`,
          ]
        : [
            `① 先看十位杆：有 <b>${a.tens}</b> 颗珠子，表示 <b>${a.tens * 10}</b>`,
            `② 再看个位杆：有 <b>${a.ones}</b> 颗珠子，表示 <b>${a.ones}</b>`,
            `③ 十位和个位合起来就是：<b>${ansDisplay}</b>`,
          ];

    return `
      <div class="ma-scene ma-abacus step-${s}">
        <div class="ma-abacus-stage">
          <div class="ma-rod-col">
            <div class="ma-rod">${tensBeads}</div>
            <div class="ma-box-lbl">十位（${hideAnswer && isCarry && s === 2 ? '?' : showTens}）</div>
          </div>
          <div class="ma-carry-arrow ${isCarry && s >= 1 ? 'show' : ''}">
            ${isCarry ? (s === 1 ? '✨ 满10进1 ⬅' : s === 2 ? '✅ 已进1!' : '') : '+'}
          </div>
          <div class="ma-rod-col">
            <div class="ma-rod">${onesBeads}</div>
            <div class="ma-box-lbl">个位（${hideAnswer && s === 2 ? '?' : showOnes}）</div>
          </div>
        </div>
        <div class="ma-caption">${captions[s]}</div>
      </div>
    `;
  }

  function renderShapeDemoAnim(a, step) {
    const s = Math.max(0, Math.min(2, step));
    const id = a.shapeId;
    let svg = '';
    if (a.dim === '3d') {
      if (id === 'sphere') {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'roll' : ''}">
          <line x1="14" y1="92" x2="166" y2="92" stroke="#cbb292" stroke-width="4" stroke-linecap="round"/>
          <g class="sd-mover"><circle cx="90" cy="54" r="36" fill="#ff7b72" stroke="#b93822" stroke-width="3.5"/><ellipse cx="77" cy="40" rx="10" ry="6" fill="rgba(255,255,255,0.5)" transform="rotate(-25 77 40)"/></g>
        </svg>`;
      } else if (id === 'cylinder') {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'spin' : ''}">
          <path d="M56,28 L56,82 A34,12 0 0,0 124,82 L124,28 Z" fill="#8ee3c0" stroke="#1b7f5e" stroke-width="3.5"/>
          <ellipse cx="90" cy="28" rx="34" ry="12" fill="${s >= 1 ? '#ffe066' : '#c9f7e3'}" stroke="#1b7f5e" stroke-width="3.5"/>
        </svg>`;
      } else if (id === 'cube') {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'pulse' : ''}">
          <polygon points="56,36 106,36 106,86 56,86" fill="${s >= 1 ? '#ffe066' : '#ffd97d'}" stroke="#b97b1e" stroke-width="3.5"/>
          <polygon points="56,36 78,18 128,18 106,36" fill="#fff3c4" stroke="#b97b1e" stroke-width="3.5"/>
          <polygon points="106,36 128,18 128,68 106,86" fill="#e6b64c" stroke="#b97b1e" stroke-width="3.5"/>
        </svg>`;
      } else {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'pulse' : ''}">
          <polygon points="30,44 122,44 122,88 30,88" fill="${s >= 1 ? '#7ec4ff' : '#9cd3ff'}" stroke="#2b6cb0" stroke-width="3.5"/>
          <polygon points="30,44 56,24 148,24 122,44" fill="#d3ecff" stroke="#2b6cb0" stroke-width="3.5"/>
          <polygon points="122,44 148,24 148,68 122,88" fill="#63a8e5" stroke="#2b6cb0" stroke-width="3.5"/>
        </svg>`;
      }
    } else {
      if (id === 'circle') {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'spin' : ''}">
          <circle cx="90" cy="55" r="36" fill="#8ee3c0" stroke="${s >= 1 ? '#e5534b' : '#1b7f5e'}" stroke-width="5"/>
        </svg>`;
      } else if (id === 'triangle') {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'pulse' : ''}">
          <polygon points="90,14 142,92 38,92" fill="#ffa8a1" stroke="#c53b34" stroke-width="4.5" stroke-linejoin="round"/>
          ${s >= 1 ? '<circle cx="90" cy="14" r="7" fill="#ffe066" stroke="#b93822" stroke-width="2"/><circle cx="142" cy="92" r="7" fill="#ffe066" stroke="#b93822" stroke-width="2"/><circle cx="38" cy="92" r="7" fill="#ffe066" stroke="#b93822" stroke-width="2"/>' : ''}
        </svg>`;
      } else if (id === 'square') {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'pulse' : ''}">
          <rect x="54" y="19" width="72" height="72" rx="4" fill="#ffd97d" stroke="#b97b1e" stroke-width="4.5"/>
          ${s >= 1 ? '<circle cx="54" cy="19" r="6" fill="#e5534b"/><circle cx="126" cy="19" r="6" fill="#e5534b"/><circle cx="54" cy="91" r="6" fill="#e5534b"/><circle cx="126" cy="91" r="6" fill="#e5534b"/>' : ''}
        </svg>`;
      } else if (id === 'rect') {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'pulse' : ''}">
          <rect x="28" y="25" width="124" height="60" rx="4" fill="#9cd3ff" stroke="#2b6cb0" stroke-width="4.5"/>
          ${s >= 1 ? '<line x1="28" y1="25" x2="152" y2="25" stroke="#e5534b" stroke-width="6"/><line x1="28" y1="85" x2="152" y2="85" stroke="#e5534b" stroke-width="6"/>' : ''}
        </svg>`;
      } else {
        svg = `<svg viewBox="0 0 180 110" class="shape-demo-svg ${s >= 1 ? 'pulse' : ''}">
          <polygon points="52,24 148,24 124,86 28,86" fill="#d5b8ff" stroke="#6c3fb3" stroke-width="4.5" stroke-linejoin="round"/>
        </svg>`;
      }
    }

    const captions = [
      `① 先仔细观察图形的外形轮廓！`,
      `② 看高亮的${a.dim === '3d' ? '面和滚动特点' : '边和尖角'}：${esc(a.feature || '')}`,
      `③ 记住特点：${esc(a.rollable || a.feature || '特征超明显！')}`,
    ];
    return `
      <div class="ma-scene ma-shape step-${s}">
        <div class="ma-shape-wrap">${svg}</div>
        <div class="ma-caption">${captions[s]}</div>
      </div>
    `;
  }

  function renderShopChangeAnim(a, step, hideAnswer) {
    const s = Math.max(0, Math.min(2, step));
    const isSum = a.mode === 'sum';
    const ansVal = hideAnswer ? '?' : isSum ? a.ans : a.change;

    if (isSum) {
      const it2 = a.item2 || { name: '蛋挞', emoji: '🥧', price: 4 };
      const captions = [
        `① 想买「${esc(a.itemName)}」<b>${a.price}元</b> 和「${esc(it2.name)}」<b>${it2.price}元</b>`,
        `② 把两份点心的价格标签滑到收银台相加！`,
        `③ 一共需要付：<b>${ansVal} 元</b>`,
      ];
      return `
        <div class="ma-scene ma-shop step-${s}">
          <div class="ma-shop-row">
            <div class="ma-shop-card">${a.emoji}<span>${esc(a.itemName)} ${a.price}元</span></div>
            <span class="ma-plus-sign ${s >= 1 ? 'bounce' : ''}">+</span>
            <div class="ma-shop-card">${it2.emoji}<span>${esc(it2.name)} ${it2.price}元</span></div>
            <span class="ma-plus-sign">=</span>
            <div class="ma-change-box ${s >= 2 ? 'glow' : ''}">💴 ${ansVal}元</div>
          </div>
          <div class="ma-caption">${captions[s]}</div>
        </div>
      `;
    }

    const captions = [
      `① 「${esc(a.itemName)}」价格是 <b>${a.price} 元</b>，你准备付 <b>${a.pay} 元</b>`,
      `② 钞票滑向老板柜台，扣掉价格 <b>${a.price} 元</b>`,
      `③ 老板找回给你：<b>${ansVal} 元</b>！`,
    ];
    return `
      <div class="ma-scene ma-shop step-${s}">
        <div class="ma-shop-row">
          <div class="ma-bill-chip ${s >= 1 ? 'slide-pay' : ''}">💴 付 ${a.pay}元</div>
          <span class="ma-plus-sign">${s >= 1 ? '➜' : '−'}</span>
          <div class="ma-shop-card">${a.emoji}<span>${esc(a.itemName)} ${a.price}元</span></div>
          <span class="ma-plus-sign">=</span>
          <div class="ma-change-box ${s >= 2 ? 'glow' : ''}">🪙 找 ${ansVal}元</div>
        </div>
        <div class="ma-caption">${captions[s]}</div>
      </div>
    `;
  }

  function renderMathAnimHtml(anim, step, opts) {
    if (!anim || !anim.type) return '';
    const o = opts || {};
    const curStep = Math.max(0, Math.min(2, Number(step) || 0));
    const hideAnswer = Boolean(o.hideAnswer);
    const isPlaying = Boolean(o.isPlaying);

    const TITLE_MAP = {
      make10: '🥟 凑十法蒸笼动画',
      break10: '✂️ 破十法 / 减法动画',
      bonds: '🧺 分与合滑块动画',
      frog_line: '🐸 数轴青蛙跳跳动画',
      abacus_carry: '🧮 计数器满十进一动画',
      shape_demo: '🔷 图形特征动态演示',
      shop_change: '💴 购物找零收银动画',
    };

    let inner = '';
    if (anim.type === 'make10') inner = renderMake10Anim(anim, curStep, hideAnswer);
    else if (anim.type === 'break10') inner = renderBreak10Anim(anim, curStep, hideAnswer);
    else if (anim.type === 'bonds') inner = renderBondsAnim(anim, curStep, hideAnswer);
    else if (anim.type === 'frog_line') inner = renderFrogLineAnim(anim, curStep, hideAnswer);
    else if (anim.type === 'abacus_carry') inner = renderAbacusCarryAnim(anim, curStep, hideAnswer);
    else if (anim.type === 'shape_demo') inner = renderShapeDemoAnim(anim, curStep);
    else if (anim.type === 'shop_change') inner = renderShopChangeAnim(anim, curStep, hideAnswer);

    return `
      <div class="math-anim-card" data-anim-type="${esc(anim.type)}">
        <div class="anim-header">
          <span class="anim-title">${TITLE_MAP[anim.type] || '💡 数学原理动画'}</span>
          <div class="anim-steps">${stepPillsHtml(3, curStep)}</div>
        </div>
        ${inner}
        <div class="anim-controls">
          <button type="button" class="btn-anim-play" data-action="anim-play">
            ${isPlaying ? '✨ 正在演示…' : curStep >= 2 ? '↻ 重播动画' : '▶ 看动画演示'}
          </button>
          <button type="button" class="btn-anim-next" data-action="anim-next-step">下一步 ➜</button>
        </div>
      </div>
    `;
  }

  // ==================== 5. 英语口语跟读卡片 ====================
  function renderSpeakStageHtml(item, st) {
    const s = st || {};
    const status = s.status || 'idle'; // idle | listening | fallback | success | retry
    const transcript = s.transcript || '';
    const supported = isSpeechRecognitionSupported();

    const waveHtml = status === 'listening' || status === 'fallback'
      ? `<div class="speak-wave" aria-hidden="true">
          <span></span><span></span><span></span><span></span><span></span><span></span><span></span>
        </div>`
      : '';

    let statusHtml = '';
    if (status === 'listening') {
      statusHtml = `<div class="speak-status listening">🎤 正在认真听你读 “${esc(item.target)}” …</div>`;
    } else if (status === 'fallback') {
      statusHtml = `<div class="speak-status fallback">📣 跟着大声读 2 遍哦！读完点下面绿按钮领星星～</div>`;
    } else if (status === 'success') {
      statusHtml = `<div class="speak-status ok">🌟 发音超棒！${transcript ? `听到啦：“${esc(transcript)}”` : '大声开口最勇敢！'}</div>`;
    } else if (status === 'retry') {
      statusHtml = `<div class="speak-status retry">💛 听到的是 “${esc(transcript)}”，再慢读一遍试试！</div>`;
    }

    return `
      <div class="speak-stage status-${status}">
        <div class="speak-emoji">${item.emoji || '🗣️'}</div>
        <div class="speak-target">${esc(item.target)}</div>
        <div class="speak-zh">${esc(item.zh || '')}</div>
        <div class="speak-btns">
          <button type="button" class="btn-speak-listen" data-action="speak-model" data-slow="0">🔊 听范读</button>
          <button type="button" class="btn-speak-listen slow" data-action="speak-model" data-slow="1">🐢 慢速读</button>
          <button type="button" class="btn-speak-mic ${status === 'listening' ? 'active' : ''}" data-action="speak-record" ${status === 'listening' ? 'disabled' : ''}>
            ${status === 'listening' ? '🎧 聆听中…' : '🎤 跟着读'}
          </button>
        </div>
        ${waveHtml}
        ${statusHtml}
        ${status !== 'success' ? `<div class="speak-self-row">
          <button type="button" class="btn-speak-done" data-action="speak-self-pass">
            ${supported ? '🗣️ 我大声读出来啦！' : '🗣️ 我大声读出来啦！（免麦克风）'}
          </button>
        </div>` : ''}
      </div>
    `;
  }

  const API = {
    createCanvasTracer,
    scoreSpokenEn,
    isSpeechRecognitionSupported,
    renderBlendStageHtml,
    renderMathAnimHtml,
    renderSpeakStageHtml,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.GZ_GRADE1_PRACTICE = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
