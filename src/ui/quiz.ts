// @ts-nocheck
/**
 * 答题舞台、数学/英语互动视觉、手写板容器 & 结算界面
 */
export function createQuizViews(ctx) {
  const {
    DATA, PRACTICE_MOD, engine, esc, unitById, badgeById, starsText, MODE_META,
    svgClock, svgShape3D, svgShape2D, svgCroc, svgMathPosition, svgRoomPrep,
    renderNpcForView, renderLessonStepper, getMathAnimStep, getMathAnimOpen, getMathAnimPlaying,
    getSpeakState, getBlendState, getMake10Moved, getTraceHasInk, getTraceShowGuide,
  } = ctx;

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
      const moved = Math.min(getMake10Moved(), v.need);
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
          <button type="button" class="btn-mini" data-action="trace-toggle-guide">${getTraceShowGuide() ? '👁 隐藏范字' : '👁 显示范字'}</button>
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
      stageInner = PRACTICE_MOD.renderBlendStageHtml(q.blend, Object.assign({}, getBlendState(), { showResult: Boolean(fb) }));
    } else if ((q.kind === 'cn_trace' || q.kind === 'en_trace') && q.trace) {
      stageInner = renderTraceWidget(q.trace);
    } else if (q.kind === 'en_speak' && q.speakItem) {
      stageInner = PRACTICE_MOD.renderSpeakStageHtml(q.speakItem, getSpeakState());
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
          <button type="button" class="btn-anim-hint ${getMathAnimOpen() ? 'open' : ''}" data-action="toggle-math-anim">
            ${getMathAnimOpen() ? '🙈 收起动画提示' : '💡 动画讲一讲'}
          </button>
        </div>`
      : '';
    const mathHintPanel = q.mathAnim && !fb && getMathAnimOpen()
      ? PRACTICE_MOD.renderMathAnimHtml(q.mathAnim, getMathAnimStep(), { hideAnswer: true, isPlaying: getMathAnimPlaying() })
      : '';
  
    // Options or interactive submit button
    let actionArea = '';
    if (q.kind === 'cn_trace' || q.kind === 'en_trace') {
      actionArea = !fb
        ? `<div class="interactive-submit-row">
            <button type="button" class="btn-primary btn-trace-done ${getTraceHasInk() ? 'ready' : ''}" data-action="trace-done" ${getTraceHasInk() ? '' : 'disabled'}>
              ${getTraceHasInk() ? '✨ 写好啦！发射能量！' : '✍️ 请先在格子里写一写'}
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
      ? PRACTICE_MOD.renderMathAnimHtml(q.mathAnim, getMathAnimStep(), { hideAnswer: false, isPlaying: getMathAnimPlaying() })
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
  

  return { renderMathVisual, renderTraceWidget, renderPlaying, renderSettled };
}
