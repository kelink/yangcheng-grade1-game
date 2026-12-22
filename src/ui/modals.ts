// @ts-nocheck
/**
 * 专项操练弹窗（含课前简报卡）、卡片大图、配音抽屉、暂停 & 家长报告
 */
export function createModalViews(ctx) {
  const {
    DATA, CARDS_MOD, PRACTICE_MOD, NPC_MOD, MATH_LAB_PRESETS, RARITY_META, engine, esc,
    cardById, seriesById, ownedCardCount, rankVoices, isNpcEnabled, renderCollectibleCard, renderTraceWidget,
    getDrillModal, getInspectCardId, getAudioModalOpen, getParentModalOpen,
    getNpcShuffleSeed, getMathAnimStep, getMathAnimPlaying, getSpeakState, getBlendState,
    getTraceHasInk, getTraceShowGuide,
  } = ctx;

  function getDrillItems(drill) {
    const p = engine.getState().progress;
    const sem = p.semester || '1A';
    const semUnits = new Set(engine.getUnitsFor(1, sem, 'all').map((u) => u.id));
    if (drill === 'cn_blend') {
      const list = DATA.CN_BLEND_BANK.filter((x) => semUnits.has(x.unit));
      return list.length ? list : DATA.CN_BLEND_BANK;
    }
    if (drill === 'cn_trace') {
      const list = DATA.CN_TRACE_BANK.filter((x) => semUnits.has(x.unit));
      return list.length ? list : DATA.CN_TRACE_BANK;
    }
    if (drill === 'math_lab') return MATH_LAB_PRESETS;
    if (drill === 'en_speak') {
      const units = engine.getUnitsFor(1, sem, 'en');
      const items = [];
      units.forEach((u) => {
        const pack = DATA.EN_UNIT_DATA[u.id];
        if (!pack) return;
        pack.words.slice(0, 4).forEach((w) => items.push({ target: w.en, zh: w.zh, emoji: w.emoji }));
        (pack.phrases || []).forEach((ph) => items.push({ target: ph.en, zh: ph.sit.replace(/[？?]/g, ''), emoji: ph.emoji }));
      });
      return items.length ? items : [{ target: 'hello', zh: '你好', emoji: '👋' }];
    }
    if (drill === 'en_trace') {
      const units = engine.getUnitsFor(1, sem, 'en');
      const items = [];
      units.forEach((u) => {
        const pack = DATA.EN_UNIT_DATA[u.id];
        if (!pack) return;
        (pack.trace || []).forEach((t) => {
          const wm = pack.words.find((w) => w.en.toLowerCase() === t.toLowerCase());
          items.push({ target: t, zh: wm ? wm.zh : `${u.code} 字母书写` });
        });
      });
      return items.length ? items : [{ target: 'Aa', zh: '字母练习' }];
    }
    return [];
  }
  
  function renderDrillModal() {
    if (!getDrillModal()) return '';
    const st = engine.getState();
    const themeId = st.progress.battleTheme || 'titan';
    const brief = NPC_MOD ? NPC_MOD.getMiniGameBriefing(getDrillModal().type) : null;
  
    if (getDrillModal().briefingOpen && brief && NPC_MOD) {
      return `
        <div class="overlay-backdrop" data-action="close-drill-bg">
          <div class="modal-box drill-modal briefing-mode">
            <div class="drill-head">
              <h2>${brief.icon} ${esc(brief.title)} · 课前简报</h2>
              <button class="icon-btn" data-action="close-drill">✕</button>
            </div>
            ${NPC_MOD.renderBriefingCardHtml(getDrillModal().type, {
              themeId,
              shuffleIdx: getNpcShuffleSeed(),
              animate: npcAnimateNext,
            })}
          </div>
        </div>
      `;
    }
  
    const items = getDrillItems(getDrillModal().type);
    const idx = ((getDrillModal().idx % items.length) + items.length) % items.length;
    const item = items[idx];
  
    let title = '专项操练';
    let body = '';
    if (getDrillModal().type === 'cn_blend') {
      title = `🔤 拼音拼读工坊（${idx + 1}/${items.length}）`;
      body = PRACTICE_MOD.renderBlendStageHtml(item, Object.assign({}, getBlendState(), { showResult: true }));
    } else if (getDrillModal().type === 'cn_trace') {
      title = `✍️ 田字格写字练习（${idx + 1}/${items.length}）`;
      body = renderTraceWidget({ mode: 'tianzige', target: item.char, pinyin: item.pinyin, strokes: item.strokes, tip: item.tip });
    } else if (getDrillModal().type === 'math_lab') {
      title = `🎬 数学原理动画实验室`;
      const tabs = MATH_LAB_PRESETS.map((pr, i) => `<button type="button" class="lab-tab ${i === idx ? 'active' : ''}" data-action="drill-jump" data-idx="${i}">${esc(pr.label)}</button>`).join('');
      body = `<div class="lab-tabs">${tabs}</div>${PRACTICE_MOD.renderMathAnimHtml(item.anim, getMathAnimStep(), { hideAnswer: false, isPlaying: getMathAnimPlaying() })}`;
    } else if (getDrillModal().type === 'en_speak') {
      title = `🎤 英语口语跟读角（${idx + 1}/${items.length}）`;
      body = PRACTICE_MOD.renderSpeakStageHtml(item, getSpeakState());
    } else if (getDrillModal().type === 'en_trace') {
      title = `✍️ 英语四线三格写字（${idx + 1}/${items.length}）`;
      body = renderTraceWidget({ mode: 'fourline', target: item.target, zh: item.zh, tip: '对齐第三条红基线，写出漂漂亮亮的英文字母！' });
    }
  
    return `
      <div class="overlay-backdrop" data-action="close-drill-bg">
        <div class="modal-box drill-modal">
          <div class="drill-head">
            <h2>${title}</h2>
            <div class="drill-head-actions">
              <button type="button" class="btn-revisit-brief" data-action="drill-briefing">📖 再看一遍</button>
              <button class="icon-btn" data-action="close-drill">✕</button>
            </div>
          </div>
          ${body}
          <div class="drill-foot">
            <button class="btn-secondary btn-sm" data-action="drill-prev">← 上一个</button>
            <button class="btn-primary btn-sm" data-action="drill-next">下一个 ➜</button>
          </div>
        </div>
      </div>
    `;
  }
  
  
  function renderInspectModal(state) {
    if (!getInspectCardId()) return '';
    const card = cardById(getInspectCardId());
    if (!card) return '';
    const count = (state.progress.cards && state.progress.cards[card.id]) || 0;
    const ser = seriesById(card.series);
    const rMeta = RARITY_META[card.rarity];
    return `<div class="overlay-backdrop" data-action="close-inspect-bg"><div class="inspect-modal rarity-${card.rarity}" id="inspect-card-stage"><div class="inspect-glare" id="inspect-glare"></div><div class="inspect-top"><span class="rarity-pill r-${card.rarity}">${rMeta.label} · ${rMeta.name}</span><span class="inspect-series">${ser ? ser.icon + ' ' + esc(ser.short) : ''}</span></div><div class="inspect-art">${CARDS_MOD.renderCardArt(card.id)}</div><h2 class="inspect-name">${esc(card.name)}</h2><div class="inspect-title">${esc(card.title)}</div><p class="inspect-flavor">${esc(card.flavor)}</p><div class="inspect-foot"><span class="pill">已拥有 ×${count}</span><button class="btn-primary btn-sm" data-action="close-inspect">收好卡牌</button></div></div></div>`;
  }
  
  function renderAudioModal(state) {
    const p = state.progress;
    const a = p.audioSettings || {};
    const zhVoices = rankVoices(true);
    const enVoices = rankVoices(false);
    const zhOptions = [`<option value="" ${!a.zhVoiceURI ? 'selected' : ''}>✨ 智能优选中文</option>`, ...zhVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.zhVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)].join('');
    const enOptions = [`<option value="" ${!a.enVoiceURI ? 'selected' : ''}>✨ 智能优选英语</option>`, ...enVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.enVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)].join('');
    const speedBtns = [{ id: 'slow', label: '慢速' }, { id: 'normal', label: '正常' }, { id: 'brisk', label: '轻快' }]
      .map((sp) => `<button class="speed-btn ${a.speed === sp.id ? 'active' : ''}" data-action="set-speed" data-speed="${sp.id}">${sp.label}</button>`).join('');
  
    return `<div class="overlay-backdrop" data-action="close-audio-bg"><div class="modal-box audio-modal">
      <h2>🎧 配音与音效设置</h2>
      <div class="audio-field"><label>中文朗读音色（${zhVoices.length} 个）</label><div class="voice-row"><select id="sel-zh-voice" data-change="zh-voice">${zhOptions}</select><button class="icon-btn" data-action="test-zh-voice">▶ 试听</button></div></div>
      <div class="audio-field"><label>英语朗读音色（${enVoices.length} 个）</label><div class="voice-row"><select id="sel-en-voice" data-change="en-voice">${enOptions}</select><button class="icon-btn" data-action="test-en-voice">▶ 试听</button></div></div>
      <div class="audio-field"><label>朗读语速</label><div class="speed-group">${speedBtns}</div></div>
      <div class="toggle-list">
        <button class="toggle-row" data-action="toggle-sound"><span>🔔 科幻光束/护盾音效</span><span class="switch ${p.soundOn ? 'on' : ''}">${p.soundOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-speech"><span>🗣️ 自动朗读题目与单词</span><span class="switch ${p.speechOn ? 'on' : ''}">${p.speechOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-praise"><span>🎉 答对语音夸奖与鼓励</span><span class="switch ${a.praiseVoiceOn !== false ? 'on' : ''}">${a.praiseVoiceOn !== false ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-npc"><span>🤖 NPC 任务提示</span><span class="switch ${a.npcEnabled !== false ? 'on' : ''}">${a.npcEnabled !== false ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-bgm"><span>🎵 轻快背景节奏</span><span class="switch ${a.bgmOn ? 'on' : ''}">${a.bgmOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-reduce-motion"><span>🫶 减弱动态与震动</span><span class="switch ${a.reduceMotion ? 'on' : ''}">${a.reduceMotion ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-reduce-flash"><span>🛡️ 减弱闪烁保护眼睛</span><span class="switch ${a.reduceFlash ? 'on' : ''}">${a.reduceFlash ? '开' : '关'}</span></button>
      </div>
      <div class="audio-field" style="margin-top:10px;"><label>震屏强度</label><div class="speed-group">${[
        { id: 0, label: '关闭' },
        { id: 0.5, label: '柔和' },
        { id: 1, label: '标准' },
      ].map((sh) => `<button class="speed-btn ${(typeof a.shakeStrength === 'number' ? a.shakeStrength : 1) === sh.id ? 'active' : ''}" data-action="set-shake" data-shake="${sh.id}">${sh.label}</button>`).join('')}</div></div>
      <div class="btn-row" style="justify-content:flex-end;margin-top:14px;"><button class="btn-primary btn-sm" data-action="close-audio">完成</button></div>
    </div></div>`;
  }
  
  function renderPausedModal() {
    return `<div class="overlay-backdrop"><div class="modal-box" style="text-align:center;"><h2>⏸ 能量补充中</h2><p style="font-size:14px;color:var(--gz-sub);margin:0 0 16px;">进度已自动保存，随时回来继续对决！</p><div class="btn-row"><button class="btn-primary" data-action="resume">继续战斗 ▶</button><button class="btn-secondary" data-action="go-home">回首页（保留进度）</button></div></div></div>`;
  }
  
  function renderParentModal(state) {
    const p = state.progress;
    const rate = (sub) => { const s = p.bySubject[sub]; return !s || !s.answered ? '暂无' : `${Math.round((s.correct / s.answered) * 100)}%（${s.correct}/${s.answered}）`; };
    const weakHtml = p.weakSpots.length ? p.weakSpots.map((w) => `<span class="weak-chip">${esc(w.topic)} ×${w.count}</span>`).join('') : '<span style="font-size:13px;color:#34d399;font-weight:700;">目前没有薄弱知识点，真棒！</span>';
    const doneUnits = Object.values(p.unitStats || {}).filter((u) => u.stars >= 1).length;
    return `<div class="overlay-backdrop" data-action="close-parent-bg"><div class="modal-box">
      <h2>👨‍👩‍👧 家长看板（v7 2D/3D 街机大乱斗）</h2>
      <div class="parent-stat-row"><span>今日答题</span><span>${p.today.correct} / ${p.today.answered} 题</span></div>
      <div class="parent-stat-row"><span>累计总星星</span><span>⭐ ${p.totalStars}（最高连对 ${p.bestStreak}）</span></div>
      <div class="parent-stat-row"><span>闯关币 / 卡册</span><span>🪙 ${p.coins} · 🃏 ${ownedCardCount(p)}/${DATA.CARDS.length}</span></div>
      <div class="parent-stat-row"><span>已点亮单元</span><span>${doneUnits} / ${DATA.UNITS.length} 单元（默认 ${p.practiceLength || 12}题/局）</span></div>
      <div class="parent-stat-row"><span>语文（新统编版）</span><span>${rate('cn')}</span></div>
      <div class="parent-stat-row"><span>数学（新人教版）</span><span>${rate('math')}</span></div>
      <div class="parent-stat-row"><span>英语（广州口语）</span><span>${rate('en')}</span></div>
      <div class="section-label" style="margin:12px 0 4px;">需要多鼓励的小知识点</div>
      <div style="margin-bottom:12px;">${weakHtml}</div>
      <div style="font-size:12px;color:var(--gz-sub);margin-bottom:12px;">注：英语下册 U1–U2 公开目录暂未核实到原文，未作编造。</div>
      <div class="btn-row" style="justify-content:space-between;"><button class="btn-secondary" style="color:#fda4af;border-color:#fb7185;" data-action="reset-all">清空全部进度</button><button class="btn-primary btn-sm" data-action="close-parent">关闭</button></div>
    </div></div>`;
  }
  

  return { getDrillItems, renderDrillModal, renderInspectModal, renderAudioModal, renderPausedModal, renderParentModal };
}
