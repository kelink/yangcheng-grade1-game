// @ts-nocheck
/**
 * 四级课程导航、顶部栏、三阶教学剧场 & v7 街机入口
 */
export function createNavViews(ctx) {
  const {
    DATA, PRACTICE_MOD, MATH_LAB_PRESETS, engine, esc, sumStats, starsText, semById, subjById, ownedCardCount,
    svgMascot, svgClock, svgShape3D, svgShape2D, svgCroc, svgMathPosition, svgRoomPrep,
    renderNpcForView, getPendingResume, getLessonView, getLessonAnimStep, getBlendState,
  } = ctx;

  function renderResumeBanner() {
    const pendingResumeSnapshot = getPendingResume();
    if (!pendingResumeSnapshot) return '';
    const r = pendingResumeSnapshot.activeRun;
    return `
      <section class="resume-banner">
        <div>
          <strong>上次有一局还没打完</strong>
          <div style="font-size:12px;color:var(--gz-sub);">进度：第 ${r.index + 1} / ${r.deck.length} 题 · 已得 ${r.starsEarned} ⭐</div>
        </div>
        <div class="resume-actions">
          <button class="btn-primary btn-sm" data-action="resume-saved">继续闯关</button>
          <button class="btn-ghost btn-sm" data-action="discard-saved">重新开始</button>
        </div>
      </section>`;
  }

  function renderTopBar(state) {
    const p = state.progress;
    const streak = state.run ? state.run.streak : 0;
    const owned = ownedCardCount(p);
    return `
      <header class="topbar">
        <button class="topbar-brand" data-action="nav-brand" title="回到首页大厅">
          <span>⚡</span><span>羊城超能特训营</span>
        </button>
        <div class="topbar-stats">
          <button class="pill coin-pill" data-action="open-album" title="打开奖品卡册与盲盒">
            <span>🪙 ${p.coins}</span>
            <span class="sep">|</span>
            <span>🃏 ${owned}/${DATA.CARDS.length}</span>
          </button>
          <span class="pill">⭐ ${p.totalStars}</span>
          ${streak >= 2 ? `<span class="pill streak">🔥 ${streak}</span>` : ''}
          <button class="icon-btn" data-action="open-audio" title="配音与音效设置" aria-label="配音与音效设置">🎧</button>
          <button class="icon-btn" data-action="open-parent" title="家长看板" aria-label="家长看板">👨‍👩‍👧</button>
          ${state.phase === 'playing' && !getLessonView() ? `<button class="icon-btn" data-action="pause" aria-label="暂停">⏸</button>` : ''}
        </div>
      </header>
    `;
  }
  
  
  
  // ==================== Step 1: 年级选择 ====================
  function renderGradeStep(state) {
    const p = state.progress;
    const g1Stat = sumStats(engine.getUnitsFor(1, 'all', 'all'), p.unitStats);
    const lastSem = semById(p.semester) || DATA.SEMESTERS[0];
    const lastSubj = subjById(p.subject) || DATA.SUBJECTS[0];
  
    const gradeCards = DATA.GRADES.map((g) => {
      if (g.unlocked) {
        return `
          <button class="grade-card unlocked" data-action="pick-grade" data-grade="${g.id}">
            <div class="grade-top">
              <span class="grade-icon">${g.icon}</span>
              <span class="grade-status live">已开启</span>
            </div>
            <div class="grade-title">${esc(g.label)}</div>
            <div class="grade-sub">${esc(g.sub)}</div>
            <div class="grade-progress">
              <span>✨ 已点亮 ${g1Stat.done}/${g1Stat.total}</span>
              <span>⭐ ${g1Stat.earned}/${g1Stat.maxStars}</span>
            </div>
            <div class="grade-cta">进入星际课堂 ➜</div>
          </button>`;
      }
      return `
        <button class="grade-card locked" data-action="locked-grade" data-label="${esc(g.label)}" aria-disabled="true">
          <div class="grade-top">
            <span class="grade-icon">${g.icon}</span>
            <span class="grade-status soon">即将上线</span>
          </div>
          <div class="grade-title">${esc(g.label)}</div>
          <div class="grade-sub">新教材闯关制作中</div>
        </button>`;
    }).join('');
  
    const quickResume = (p.unitStats && Object.keys(p.unitStats).length > 0) || p.totalAnswered > 0
      ? `<button class="shortcut-pill" data-action="jump-last">回到上次：一年级 · ${esc(lastSem.short)} · ${lastSubj.icon} ${esc(lastSubj.name)} ➜</button>`
      : '';
  
    const badgesHtml = DATA.BALANCE.badges
      .map((b) => `<div class="badge-item ${p.badges.includes(b.id) ? 'unlocked' : 'locked'}" title="${esc(b.desc)}"><span class="badge-icon">${b.icon}</span><span class="badge-name">${esc(b.name)}</span></div>`)
      .join('');
  
    return `
      <section class="hero v5-hero">
        ${svgMascot()}
        <div class="hero-copy">
          <div class="hero-kicker">v7 2D/3D 街机大挑战 · NPC 任务带飞</div>
          <h1>羊城超能特训营 · 知识大乱斗</h1>
          <p>紫晶灭建国 · 三角洲撤离 · 潮流蛋仔派 · 植物保卫战！边打边学直接封神，全场MVP就是你！</p>
          <div class="curriculum-tags">
            <span class="tag-chip">📕 拼音拼读 + 田字格</span>
            <span class="tag-chip">📗 7大原理动画</span>
            <span class="tag-chip">📘 口语跟读 + 四线三格</span>
          </div>
          ${quickResume}
        </div>
      </section>
      ${renderResumeBanner()}
      ${renderNpcForView(state, 'bar', 'home')}
      <button class="arcade-home-entry" data-action="open-arcade" type="button">
        <div class="arcade-home-left">
          <div class="arcade-home-icon">🕹️</div>
          <div>
            <div class="arcade-home-title">2D / 3D 街机大挑战 <span class="arcade-new-pill">v7 NEW</span></div>
            <div class="arcade-home-sub">蛋仔霓虹跑酷 · 植物量子炮台 · Three.js 3D 光速穿门（全真题联动）</div>
          </div>
        </div>
        <span class="arcade-home-cta">开飙 ➜</span>
      </button>
      <div class="step-heading">
        <span class="step-badge">第 1 步</span>
        <h2>选择年级上号</h2>
      </div>
      <div class="grade-grid">${gradeCards}</div>
      <section class="promo-strip" data-action="open-gacha">
        <div class="promo-left">
          <span class="promo-icons">🥚⚡🛰️🌱</span>
          <div>
            <strong>全息盲盒卡册（${ownedCardCount(p)}/${DATA.CARDS.length}）</strong>
            <div class="promo-sub">当前拥有 <b>${p.coins}</b> 闯关币 · 强化 12/16 题额外多得 +15/+35 币！</div>
          </div>
        </div>
        <span class="promo-btn">${p.coins >= DATA.BALANCE.economy.singlePackCost ? '开空投盲盒 ➜' : '逛逛卡册 ➜'}</span>
      </section>
      <section class="mini-badges">
        <div class="section-label" style="margin:0 0 10px;">🏅 我的超能荣耀徽章（${p.badges.length} / ${DATA.BALANCE.badges.length}）</div>
        <div class="badge-grid">${badgesHtml}</div>
      </section>
    `;
  }
  
  // ==================== Step 2: 学期选择 ====================
  function renderSemesterStep(state) {
    const p = state.progress;
    const semCards = DATA.SEMESTERS.map((s) => {
      const units = engine.getUnitsFor(1, s.id, 'all');
      const st = sumStats(units, p.unitStats);
      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      return `
        <button class="big-choice-card sem-${s.id} ${p.semester === s.id ? 'remembered' : ''}" data-action="pick-sem" data-sem="${s.id}">
          <div class="choice-top">
            <span class="choice-icon">${s.icon}</span>
            <span class="choice-pill">${st.total} 个单元</span>
          </div>
          <div class="choice-title">${esc(s.label)}</div>
          <div class="choice-desc">${esc(s.desc)}</div>
          <div class="choice-bar"><div class="choice-bar-fill" style="width:${pct}%"></div></div>
          <div class="choice-foot">
            <span>已点亮 ${st.done}/${st.total} 单元</span>
            <span>⭐ ${st.earned}/${st.maxStars}</span>
          </div>
          <div class="choice-cta">选择学期 ➜</div>
        </button>`;
    }).join('');
  
    return `
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">一年级</span>
      </nav>
      <div class="step-heading"><span class="step-badge">第 2 步</span><h2>选择上 / 下学期</h2></div>
      ${renderNpcForView(state, 'compact', 'sem')}
      <div class="semester-grid">${semCards}</div>
      <div class="step-hint-card">
        <span>⚡ 升级玩法：</span>
        <span>每个单元现在都有 <b>① 学原理 → ② 学方法 → ③ 闯关练</b> 三阶体验，答对触发英雄光束对波特效！</span>
      </div>
    `;
  }
  
  // ==================== Step 3: 独立科目选择 ====================
  function renderSubjectStep(state) {
    const p = state.progress;
    const sem = semById(p.semester) || DATA.SEMESTERS[0];
  
    const subjCards = DATA.SUBJECTS.map((sub) => {
      const units = engine.getUnitsFor(1, sem.id, sub.id);
      const st = sumStats(units, p.unitStats);
      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
      const extraCount = units.filter((u) => u.isExtra).length;
      const note =
        sub.id === 'en' && sem.id === '1B' ? '已核实核心 U3–U6（U1–U2 待补）'
          : extraCount > 0 ? `含 ${extraCount} 个趣味拓展单元` : `${st.total} 个教材同步单元`;
  
      return `
        <button class="subject-card theme-${sub.theme}" data-action="pick-subj" data-subj="${sub.id}">
          <div class="subj-card-head">
            <span class="subj-card-icon">${sub.icon}</span>
            <span class="subj-version">${esc(sub.textbook)}</span>
          </div>
          <div class="subj-card-name">${esc(sub.name)}</div>
          <div class="subj-card-tagline">${esc(sub.tagline)}</div>
          <div class="subj-card-note">${esc(note)}</div>
          <div class="choice-bar"><div class="choice-bar-fill" style="width:${pct}%"></div></div>
          <div class="choice-foot"><span>已点亮 ${st.done}/${st.total}</span><span>⭐ ${st.earned}/${st.maxStars}</span></div>
          <div class="subj-card-cta">进入${esc(sub.name)}单元 ➜</div>
        </button>`;
    }).join('');
  
    return `
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <button class="crumb-btn" data-action="nav-to" data-step="semester">一年级</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">${esc(sem.short)}</span>
      </nav>
      <div class="step-heading"><span class="step-badge">第 3 步</span><h2>选择独立科目（${esc(sem.label)}）</h2></div>
      ${renderNpcForView(state, 'compact', 'subj')}
      <div class="subject-grid">${subjCards}</div>
      <div class="mix-strip">
        <div>
          <strong>🐐 想来一局跨学科 Boss 挑战？</strong>
          <div style="font-size:12px;color:var(--gz-sub);">${esc(sem.short)}语数英随机轮流上桌，不含拓展钟表</div>
        </div>
        <button class="btn-secondary btn-sm" data-action="start-mode" data-mode="mix">全科随机挑战</button>
      </div>
    `;
  }
  
  // ==================== Step 4: 专属单元列表（含强化题量 + 专项操练栏） ====================
  function renderUnitsStep(state) {
    const p = state.progress;
    const sem = semById(p.semester) || DATA.SEMESTERS[0];
    const subj = subjById(p.subject) || DATA.SUBJECTS[0];
    const units = engine.getUnitsFor(1, sem.id, subj.id);
    const st = sumStats(units, p.unitStats);
    const curLen = p.practiceLength || 12;
  
    const semSwitch = DATA.SEMESTERS.map(
      (s) => `<button class="quick-pill ${sem.id === s.id ? 'active' : ''}" data-action="switch-sem" data-sem="${s.id}">${s.icon} ${esc(s.short)}</button>`
    ).join('');
    const subjSwitch = DATA.SUBJECTS.map(
      (s) => `<button class="quick-pill subj-${s.id} ${subj.id === s.id ? 'active' : ''}" data-action="switch-subj" data-subj="${s.id}">${s.icon} ${esc(s.name)}</button>`
    ).join('');
  
    const lenButtons = DATA.BALANCE.practiceLengths
      .map((pl) => `
        <button class="diff-btn len-btn ${curLen === pl.id ? 'active' : ''}" data-action="set-length" data-len="${pl.id}">
          <span class="diff-name">${esc(pl.label)}</span>
          <span class="diff-desc">${pl.bonusCoins > 0 ? `+${pl.bonusCoins} 币奖励` : esc(pl.desc)}</span>
        </button>`)
      .join('');
  
    // Subject-specific drill strip
    let drillStrip = '';
    if (subj.id === 'cn') {
      drillStrip = `
        <div class="drill-strip">
          <span class="drill-lbl">🎯 语文专项操练：</span>
          <button class="drill-btn" data-action="open-drill" data-drill="cn_blend">🔤 拼音拼读工坊</button>
          <button class="drill-btn" data-action="open-drill" data-drill="cn_trace">✍️ 田字格写字</button>
        </div>`;
    } else if (subj.id === 'math') {
      drillStrip = `
        <div class="drill-strip">
          <span class="drill-lbl">🎬 数学原理实验室：</span>
          <button class="drill-btn math" data-action="open-drill" data-drill="math_lab">✨ 打开 7 大原理动画演示</button>
        </div>`;
    } else {
      drillStrip = `
        <div class="drill-strip">
          <span class="drill-lbl">🎯 英语专项操练：</span>
          <button class="drill-btn en" data-action="open-drill" data-drill="en_speak">🎤 口语跟读角</button>
          <button class="drill-btn en" data-action="open-drill" data-drill="en_trace">✍️ 四线三格写字母</button>
        </div>`;
    }
  
    const unitCardsHtml = units.map((u) => {
      const us = p.unitStats && p.unitStats[u.id];
      const stars = us ? us.stars : 0;
      const isCleared = stars >= 1;
      return `
        <div class="unit-card ${u.subject} ${u.isExtra ? 'extra' : ''} ${isCleared ? 'cleared' : ''}" role="button" tabindex="0" data-action="open-unit-lesson" data-unit="${u.id}">
          <div class="unit-top">
            <span class="unit-code-group">
              <span class="unit-code">${esc(u.code)}</span>
              ${u.isExtra ? `<span class="extra-badge">拓展</span>` : ''}
            </span>
            <span class="unit-stars">${starsText(stars)}</span>
          </div>
          <div class="unit-title"><span>${u.icon}</span><span>${esc(u.title)}</span></div>
          <div class="unit-desc">${esc(u.desc)}</div>
          <div class="unit-foot">
            <span>${isCleared ? `最佳 ${us.bestAccuracy}%` : '学原理→学方法→闯关'}</span>
            <span class="unit-go">出战 ➜</span>
          </div>
          <div class="unit-arcade-row">
            <button type="button" class="unit-arcade-btn" data-action="unit-arcade" data-game="eggy_runner" data-unit="${u.id}" data-subj="${u.subject}">🥚 2D跑酷</button>
            <button type="button" class="unit-arcade-btn" data-action="unit-arcade" data-game="plant_blaster" data-unit="${u.id}" data-subj="${u.subject}">🌿 2D炮台</button>
            <button type="button" class="unit-arcade-btn is-3d" data-action="unit-arcade" data-game="neon_rush_3d" data-unit="${u.id}" data-subj="${u.subject}">🚀 3D穿门</button>
          </div>
        </div>`;
    }).join('');
  
    const enNotice = subj.id === 'en' && sem.id === '1B'
      ? `<div class="step-hint-card" style="margin-top:12px;"><span>📝 说明：</span><span>广州出版社《英语口语》下册 Unit 1–2 公开目录暂未核实到精确标题，未作编造；当前收录已核实核心单元 U3–U6。</span></div>`
      : '';
  
    return `
      <nav class="breadcrumb" aria-label="课程路径">
        <button class="crumb-btn" data-action="nav-to" data-step="grade">🏠 年级</button>
        <span class="crumb-sep">›</span>
        <button class="crumb-btn" data-action="nav-to" data-step="semester">一年级</button>
        <span class="crumb-sep">›</span>
        <button class="crumb-btn" data-action="nav-to" data-step="subject">${esc(sem.short)}</button>
        <span class="crumb-sep">›</span>
        <span class="crumb-cur">${subj.icon} ${esc(subj.name)}</span>
      </nav>
      <section class="unit-hero theme-${subj.theme}">
        <div class="unit-hero-main">
          <span class="unit-hero-icon">${subj.icon}</span>
          <div>
            <div class="unit-hero-version">${esc(subj.textbook)} · 一年级${esc(sem.label)}</div>
            <h2>${esc(subj.name)}专属单元（${st.done}/${st.total} 已点亮）</h2>
          </div>
        </div>
        <button class="btn-primary btn-sm" data-action="start-mode" data-mode="${subj.id}">本学科 ${curLen}题 闯关</button>
      </section>
      <div class="quick-switch-bar">
        <div class="quick-group">${subjSwitch}</div>
        <div class="quick-group">${semSwitch}</div>
      </div>
      ${drillStrip}
      ${renderNpcForView(state, 'compact', 'units')}
      <div class="diff-row">${lenButtons}</div>
      <div class="unit-grid">${unitCardsHtml}</div>
      ${enNotice}
    `;
  }
  
  // ==================== 三阶教学剧场：① 学原理 → ② 学方法 → ③ 闯关练 ====================
  function renderLessonStepper(activeStep) {
    const steps = [
      { id: 'principle', label: '学原理' },
      { id: 'method', label: '学方法' },
      { id: 'practice', label: '闯关练' },
    ];
    const order = ['principle', 'method', 'practice'];
    const curIdx = order.indexOf(activeStep);
    return `
      <div class="lesson-stepper" role="navigation" aria-label="学习阶段">
        ${steps.map((s, i) => `
          <div class="ls-item ${i === curIdx ? 'active' : i < curIdx ? 'done' : ''}">
            <span class="ls-dot">${i < curIdx ? '✓' : i + 1}</span>
            <span class="ls-label">${s.label}</span>
          </div>
        `).join('<span class="ls-line"></span>')}
      </div>`;
  }
  
  function renderPrincipleVisual(visualKey) {
    if (visualKey === 'make10') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[0].anim, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'break10') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[1].anim, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'bonds') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[2].anim, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'frog_line') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[3].anim, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'abacus') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[4].anim, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'shape_3d') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[5].anim, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'shape_2d') return PRACTICE_MOD.renderMathAnimHtml({ type: 'shape_demo', dim: '2d', shapeId: 'triangle', name: '三角形', feature: '3 条直边 + 3 个尖尖的角', rollable: '稳固牢靠！' }, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'shop') return PRACTICE_MOD.renderMathAnimHtml(MATH_LAB_PRESETS[6].anim, getLessonAnimStep(), { hideAnswer: false });
    if (visualKey === 'tenframe') return `<div class="tenframe-area"><div class="steamer full-ten">${Array.from({ length: 10 }, (_, i) => `<div class="slot ${i < 7 ? 'filled-a' : 'filled-b'}">${i < 7 ? '🥟' : '🍓'}</div>`).join('')}</div></div>`;
    if (visualKey === 'clock') return svgClock(3, 30);
    if (visualKey === 'math_pos') return svgMathPosition('左');
    if (visualKey === 'cn_blend_demo') {
      return PRACTICE_MOD.renderBlendStageHtml(
        { initial: 'b', final: 'a', toneFinal: 'ā', syllable: 'bā', char: '八', word: '八个', emoji: '8️⃣', tip: '点「拼一拼！」感受声母韵母能量碰撞！' },
        Object.assign({}, getBlendState(), { showResult: true })
      );
    }
    if (visualKey === 'cn_qing') {
      return `<div class="principle-cards">
        <div class="pc-chip"><b>氵+ 青 = 清</b><span>河水清清</span></div>
        <div class="pc-chip"><b>日 + 青 = 晴</b><span>天气晴朗</span></div>
        <div class="pc-chip"><b>讠+ 青 = 请</b><span>请问你好</span></div>
        <div class="pc-chip"><b>忄+ 青 = 情</b><span>好心情</span></div>
      </div>`;
    }
    if (visualKey === 'cn_combo') {
      return `<div class="principle-cards">
        <div class="pc-chip"><b>日 + 月 = 明</b><span>日月同辉</span></div>
        <div class="pc-chip"><b>人+人+人 = 众</b><span>人山人海</span></div>
        <div class="pc-chip"><b>木 + 木 = 林</b><span>双木成林</span></div>
      </div>`;
    }
    if (visualKey === 'en_prep_demo') return svgRoomPrep('on');
    if (visualKey === 'en_fourline') {
      return `<div class="fourline-preview">
        <div class="fl-line blue"><span>顶线 Top</span></div>
        <div class="fl-line dashed"><span>中线 Mid</span></div>
        <div class="fl-line red"><span>基线 Base</span></div>
        <div class="fl-line blue"><span>底线 Bottom</span></div>
        <div class="fl-word">Aa · Bb · hi</div>
      </div>`;
    }
    return `<div class="principle-badge-hero">⚡ 观察规律 → 掌握方法 → 光速破盾！</div>`;
  }
  
  function renderLessonTheater(state) {
    const lv = getLessonView();
    const lesson = lv ? engine.getLessonFor(lv.unitId) : null;
    if (!lesson) { return renderGradeStep(state); }
    const u = lesson.unit;
    const curLen = state.progress.practiceLength || 12;
  
    if (getLessonView().step === 'principle') {
      return `
          <section class="lesson-card">
          ${renderLessonStepper('principle')}
          ${renderNpcForView(state, 'compact', 'lesson_p')}
          <div class="lesson-head">
            <div>
              <span class="q-tag ${u.subject}">${esc(u.code)} · ${esc(u.title)}</span>
              <h2>⚡ 原理舱：${esc(lesson.principle.title)}</h2>
            </div>
            <button class="icon-btn" data-action="lesson-speak">🔊 听讲解</button>
          </div>
          <p class="lesson-summary">${esc(lesson.principle.summary)}</p>
          <div class="lesson-visual-box">${renderPrincipleVisual(lesson.principle.visual)}</div>
          <div class="lesson-actions">
            <button class="btn-secondary btn-sm" data-action="lesson-close">← 返回</button>
            <button class="btn-ghost btn-sm" data-action="lesson-skip">跳过直接练 ⏭</button>
            <button class="btn-primary" data-action="lesson-to-method">懂原理啦！学方法 ➜</button>
          </div>
        </section>
      `;
    }
  
    // Method step
    const mIdx = Math.min(lesson.method.steps.length - 1, getLessonView().methodIdx || 0);
    const stepsHtml = lesson.method.steps.map((txt, i) => `
      <button type="button" class="method-step-card ${i === mIdx ? 'active' : i < mIdx ? 'done' : ''}" data-action="lesson-method-step" data-idx="${i}">
        <span class="ms-badge">${i < mIdx ? '✓' : i + 1}</span>
        <span class="ms-text">${esc(txt.replace(/^[①②③④⑤]\s*/, ''))}</span>
      </button>
    `).join('');
  
    return `
      <section class="lesson-card">
        ${renderLessonStepper('method')}
        ${renderNpcForView(state, 'compact', 'lesson_m')}
        <div class="lesson-head">
          <div>
            <span class="q-tag ${u.subject}">${esc(u.code)} · 核心秘籍</span>
            <h2>🛠️ 通关方法：${esc(lesson.method.rule)}</h2>
          </div>
          <button class="icon-btn" data-action="lesson-speak">🔊 读口诀</button>
        </div>
        <div class="method-steps-list">${stepsHtml}</div>
        <div class="lesson-tip-bar">💡 秘籍：点击每张卡点亮能量，准备好了直接开干拿捏对面！（本局 ${curLen} 题强化）</div>
        <div class="lesson-actions">
          <button class="btn-secondary btn-sm" data-action="lesson-back-principle">← 回看原理</button>
          <button class="btn-ghost btn-sm" data-action="lesson-skip">跳过直接练 ⏭</button>
          <button class="btn-primary" data-action="lesson-start-practice">🚀 出战闯关（${curLen}题）</button>
        </div>
      </section>
    `;
  }
  

  return { renderTopBar, renderResumeBanner, renderGradeStep, renderSemesterStep, renderSubjectStep, renderUnitsStep, renderLessonStepper, renderLessonTheater };
}
