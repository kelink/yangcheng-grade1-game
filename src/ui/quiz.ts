// @ts-nocheck
/**
 * 答题舞台、数学/英语互动视觉、手写板容器 & 结算界面
 */
import { icon } from './icons.ts';
import { renderCombatSupplyBar, renderMissionResultCard } from './campaign.ts';

export function createQuizViews(ctx) {
  const {
    DATA, PRACTICE_MOD, engine, esc, unitById, badgeById, themeById, starsText, MODE_META,
    svgClock, svgShape3D, svgShape2D, svgCroc, svgMathPosition, svgRoomPrep,
    renderNpcForView, renderLessonStepper, getMathAnimStep, getMathAnimOpen, getMathAnimPlaying,
    getSpeakState, getBlendState, getMake10Moved, getTraceHasInk, getTraceShowGuide,
    getEliminatedIndices, getFlareHint,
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
      const note = isFull ? `蒸笼凑满 10 啦！右边剩 ${left}，10 + ${left}！` : `点右边🍓放进蒸笼凑满 10（还差 ${v.need - moved} 个）`;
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
      return `<div class="shop-stage"><div class="shop-tag"><div style="font-size:38px;">${v.item.emoji}</div><div style="font-size:14px;font-weight:900;">${esc(v.item.name)} · ${v.item.price}元</div></div><span style="font-size:18px;font-weight:900;">← 付款</span><div class="shop-bill">¥ ${v.pay} 元</div></div>`;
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
          <button type="button" class="btn-mini" data-action="trace-undo">撤销</button>
          <button type="button" class="btn-mini" data-action="trace-clear">重写</button>
          <button type="button" class="btn-mini" data-action="trace-toggle-guide">${getTraceShowGuide() ? '隐藏范字' : '显示范字'}</button>
          <button type="button" class="btn-mini" data-action="speak">${icon('volume', 12)} 朗读</button>
        </div>
      </div>
    `;
  }

  function renderPlaying(state) {
    const r = state.run;
    const q = r.currentQuestion;
    if (!q) return '';
    const pct = Math.min(100, Math.round((r.index / Math.max(1, r.total)) * 100));
    const fb = r.lastFeedback;
    const meta = r.unitId ? unitById(r.unitId) : null;
    const headerLabel = r.mission ? r.mission.title : (meta ? `${meta.code} ${meta.title}` : `${MODE_META[r.mode].name}`);
    const beatsArr = r.mission && Array.isArray(r.mission.beats) && r.mission.beats.length ? r.mission.beats : null;
    const beatIdx = beatsArr && q.beatId ? beatsArr.findIndex((b) => b.id === q.beatId) : -1;
    const beatLabel = beatIdx >= 0 ? ` · 知识点 ${beatIdx + 1}/${beatsArr.length} ${beatsArr[beatIdx].label}` : '';
    const eliminated = getEliminatedIndices ? getEliminatedIndices() : [];
    const flareHint = getFlareHint ? getFlareHint() : '';
    const campaign = state.progress.campaign;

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

    const mathHintToggle = q.mathAnim && !fb
      ? `<div class="math-anim-toggle-row">
          <button type="button" class="btn-anim-hint ${getMathAnimOpen() ? 'open' : ''}" data-action="toggle-math-anim">
            ${getMathAnimOpen() ? '收起动画提示' : '动画讲一讲'}
          </button>
        </div>`
      : '';
    const mathHintPanel = q.mathAnim && !fb && getMathAnimOpen()
      ? PRACTICE_MOD.renderMathAnimHtml(q.mathAnim, getMathAnimStep(), { hideAnswer: true, isPlaying: getMathAnimPlaying() })
      : '';

    let actionArea = '';
    if (q.kind === 'cn_trace' || q.kind === 'en_trace') {
      actionArea = !fb
        ? `<div class="interactive-submit-row">
            <button type="button" class="btn-primary btn-trace-done ${getTraceHasInk() ? 'ready' : ''}" data-action="trace-done" ${getTraceHasInk() ? '' : 'disabled'}>
              ${getTraceHasInk() ? '写好了 · 提交确认' : '请先在格子里书写'}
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
          const isElim = eliminated.includes(idx) && !fb;
          if (isElim) cls += ' is-eliminated';
          if (fb) {
            if (String(opt.value) === String(fb.answer)) cls += ' correct';
            else if (String(opt.value) === String(fb.chosen) && !fb.correct) cls += ' wrong';
          }
          return `<button class="${cls}" data-action="answer" data-idx="${idx}" data-value="${esc(opt.value)}" ${opt.speak ? `data-opt-speak="${esc(opt.speak)}"` : ''} ${fb || isElim ? 'disabled' : ''}>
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

    const burstOps = [
      { id: 'eggy_runner', label: '疾速突防' },
      { id: 'plant_blaster', label: '防空雷达' },
      { id: 'neon_rush_3d', label: '星门撤离' },
    ];
    const burstOp = burstOps[(r.index + (r.streak || 0)) % burstOps.length];

    const feedbackHtml = fb
      ? `<div class="feedback-panel ${fb.correct ? 'ok' : 'try'}">
          <div class="feedback-title">
            <span>${icon(fb.correct ? 'check' : 'shield', 18)}</span>
            <span>${esc(fb.praise)}</span>
            ${fb.correct ? `<span class="pill tabular">+${fb.starsGained} 星${fb.comboBonus ? ' · 连击' : ''}</span>` : ''}
            ${fb.correct && fb.shotDamage ? `<span class="pill tabular">${esc(fb.weaponName || '脉冲枪')} -${fb.shotDamage}</span>` : ''}
            ${!fb.correct && fb.shieldBlocked ? `<span class="pill tabular">护盾格挡</span>` : (!fb.correct && fb.hpLost ? `<span class="pill tabular" style="color:#FCA5A5;">HP -${fb.hpLost}</span>` : '')}
          </div>
          <div class="feedback-hint">${fb.correct ? (fb.reward ? `补给「${esc(fb.reward.name)}」 ` : '') : (q.interactive ? '' : `云雀讲解：正确答案是「${esc(fb.answer)}」。`)}${esc(fb.correct ? (fb.hint || '') : (fb.explain || fb.hint || ''))}${!fb.correct && fb.retryQueued ? ' 同类暗号马上再来一发，这次一定行！' : ''}</div>
          ${fbMathAnim}
          ${fb.newBadges && fb.newBadges.length ? `<div class="new-badge-note">解锁徽章：${fb.newBadges.map((id) => { const b = badgeById(id); return b ? esc(b.name) : id; }).join('、')}</div>` : ''}
          ${fb.correct
            ? `<div class="feedback-actions-row">
                <button class="btn-primary btn-burst-launch" data-action="start-burst" data-game="${burstOp.id}">${icon('rocket', 16)} 出击爽玩 10 秒！<span>${burstOp.label} · 赚金币</span></button>
                <button class="btn-secondary btn-burst-skip" data-action="next">${r.bossDefeated ? '击破 Boss · 领取战利品！' : (r.index + 1 >= r.total ? '查看战绩与奖励' : '直接下一题')} ${icon('chevronRight', 14)}</button>
              </div>`
            : `<button class="btn-primary" data-action="next">${r.index + 1 >= r.total ? '查看战绩与奖励' : '下一回合'} ${icon('chevronRight', 15)}</button>`}
        </div>`
      : '';

    const canElim = !fb && !q.interactive && Array.isArray(q.options) && q.options.length > 2;
    const supplyBarHtml = campaign ? renderCombatSupplyBar(campaign, r.mission || null, canElim, flareHint) : '';

    const trayHtml = r.dimsum.length
      ? r.dimsum.map((d) => `<span class="dimsum-icon" title="${esc(d.name)}">${d.emoji}</span>`).join('')
      : `<span style="font-weight:600;opacity:0.75;">答对触发战术命中反馈与补给记录</span>`;

    return `
      ${supplyBarHtml}
      <section class="game-card subj-${q.subject}">
        ${r.unitId ? renderLessonStepper('practice') : ''}
        <div class="progress-wrap">
          <div class="progress-meta tabular">
            <span class="progress-title">${esc(headerLabel)}${beatLabel} · ${r.index + 1}/${r.total}</span>
            <span>本局 ${r.starsEarned} 星</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        ${renderNpcForView(state, 'compact', `play_${q.id}`)}
        <div class="question-top">
          <div><span class="q-tag ${q.subject}">${esc(q.tag)}</span>${q.isRetry ? `<span class="q-tag retry">复盘再战</span>` : ''}</div>
          <button class="icon-btn" data-action="speak">${icon('volume', 14)} 再读</button>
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
        <div class="history-row tabular">
          <span>${i === 0 ? '[NEW] ' : ''}${esc(h.unitLabel || (MODE_META[h.mode] ? MODE_META[h.mode].name : h.mode))}</span>
          <span><strong>${h.correct}/${h.total}</strong>（${h.accuracy}%） · ${h.starsEarned} 星</span>
        </div>`)
      .join('');

    const rank = engine.getRankForAccuracy ? engine.getRankForAccuracy(s.accuracy) : { tier: 'S', label: '稳稳拿捏', color: '#10B981' };
    const th = themeById ? themeById(p.battleTheme || 'delta') : DATA.BATTLE_THEMES[0];
    const missionRes = s.missionResolution || null;
    const missionCardHtml = r.mission && missionRes && p.campaign
      ? renderMissionResultCard(r.mission, missionRes, p.campaign, s.correct, s.total)
      : '';
    const victoryLine = missionRes
      ? (missionRes.passed ? '任务完成 · 物资已空投入库' : '考核未通过 · 调整状态再战')
      : (s.accuracy >= 90 ? '任务圆满完成 · 教科书级高分' : s.accuracy >= 70 ? '作战胜利 · 战果已录入档案' : '稳住节奏 · 再战一局反超');

    return `
      <section class="card-panel">
        <div class="rank-badge-wrap tabular" style="--rank-color:${rank.color};">
          <span class="rank-tier">${esc(rank.tier)}</span>
          <span class="rank-label">${esc(rank.label)}</span>
        </div>
        ${r.unitId ? `<div class="settled-stars tabular">${starsText(unitStars)}</div>` : ''}
        <h2 class="settled-title">${victoryLine}</h2>
        <div class="settled-sub">目标战区：${r.mission ? esc(r.mission.title) : (th ? esc(th.bossName) : '主线关卡')}</div>
        ${missionCardHtml}
        ${renderNpcForView(state, 'compact', 'victory')}
        <div class="coin-reward-banner">
          <div class="coin-reward-big tabular">${icon('coin', 20)} +${s.coinsEarned || 0} 闯关币</div>
          <div class="coin-reward-sub">${breakdownParts.join(' · ')}（余额 ${p.coins} 币）</div>
          ${canAfford
            ? `<button class="btn-gacha-cta" data-action="open-gacha">${icon('package', 15)} 开启盲盒补给（可抽 ${Math.floor(p.coins / packCost)} 包）</button>`
            : `<div class="coin-reward-hint">再攒 ${packCost - p.coins} 币即可开启盲盒补给</div>`}
        </div>
        <div class="summary-grid tabular">
          <div class="stat-box"><span class="stat-val">${s.accuracy}%</span><span class="stat-lbl">正确率</span></div>
          <div class="stat-box"><span class="stat-val">+${s.starsEarned}</span><span class="stat-lbl">获得星数</span></div>
          <div class="stat-box"><span class="stat-val">${s.maxStreak}</span><span class="stat-lbl">最高连对</span></div>
        </div>
        <div class="dimsum-tray" style="justify-content:center;margin-bottom:10px;">
          ${r.dimsum.map((d) => `<span class="dimsum-icon" title="${esc(d.name)}">${d.emoji}</span>`).join('') || '<span>下次继续拿满补给</span>'}
        </div>
        ${r.newBadges.length ? `<div class="badge-unlock-banner">解锁新勋章：${r.newBadges.map((id) => { const b = badgeById(id); return b ? esc(b.name) : id; }).join('、')}</div>` : ''}
        <div class="section-label" style="text-align:left;margin-top:12px;">近期战绩记录</div>
        <div class="history-list">${historyHtml || '<div style="font-size:13px;color:var(--gz-sub);">暂无记录</div>'}</div>
        <div class="btn-row">
          ${missionRes
            ? `<button class="btn-secondary" data-action="open-poster" data-poster-source="quiz">${icon('download', 15)} 生成战报档案 PNG</button>
               <button class="btn-secondary" data-action="go-home">回终端首页</button>`
            : `<button class="btn-primary" data-action="replay" data-mode="${r.mode}" data-unit="${r.unitId || ''}">${icon('refresh', 15)} 再来一局</button>
               <button class="btn-secondary" data-action="open-poster" data-poster-source="quiz">${icon('download', 15)} 生成战报档案 PNG</button>
               <button class="btn-secondary" data-action="go-units">回单元列表</button>
               <button class="btn-secondary" data-action="go-home">回终端首页</button>`}
        </div>
      </section>
    `;
  }

  return { renderMathVisual, renderTraceWidget, renderPlaying, renderSettled };
}
