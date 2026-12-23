// @ts-nocheck
/**
 * 专项操练弹窗、自定义皮肤挂载弹窗、战报档案 PNG 弹窗、卡片大图、配音抽屉、暂停 & 家长看板
 */
import { SKIN_SLOTS, getAllSkins } from '../storage/skins.ts';
import { getSquadMember, getCharacterCardUrl, type SquadRole } from '../characters/squad.ts';
import { getCardVisualMeta } from './album.ts';
import { icon } from './icons.ts';

export function createModalViews(ctx) {
  const {
    DATA, CARDS_MOD, PRACTICE_MOD, NPC_MOD, MATH_LAB_PRESETS, RARITY_META, engine, esc,
    cardById, seriesById, ownedCardCount, rankVoices, renderCollectibleCard, renderTraceWidget,
    getDrillModal, getInspectCardId, getInspectOperatorRole, getAudioModalOpen, getParentModalOpen,
    getSkinModalOpen, getPosterDataUrl, getPosterTitle,
    getNpcShuffleSeed, getMathAnimStep, getMathAnimPlaying, getSpeakState, getBlendState,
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
    const themeId = st.progress.battleTheme || 'delta';
    const brief = NPC_MOD ? NPC_MOD.getMiniGameBriefing(getDrillModal().type) : null;

    if (getDrillModal().briefingOpen && brief && NPC_MOD) {
      return `
        <div class="overlay-backdrop" data-action="close-drill-bg">
          <div class="modal-box drill-modal briefing-mode">
            <div class="drill-head">
              <h2>${esc(brief.title)} · 课前简报</h2>
              <button class="icon-btn" data-action="close-drill" aria-label="关闭">${icon('close', 15)}</button>
            </div>
            ${NPC_MOD.renderBriefingCardHtml(getDrillModal().type, {
              themeId,
              shuffleIdx: getNpcShuffleSeed(),
              animate: false,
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
      title = `拼音拼读工坊（${idx + 1}/${items.length}）`;
      body = PRACTICE_MOD.renderBlendStageHtml(item, Object.assign({}, getBlendState(), { showResult: true }));
    } else if (getDrillModal().type === 'cn_trace') {
      title = `田字格写字练习（${idx + 1}/${items.length}）`;
      body = renderTraceWidget({ mode: 'tianzige', target: item.char, pinyin: item.pinyin, strokes: item.strokes, tip: item.tip });
    } else if (getDrillModal().type === 'math_lab') {
      title = '数学原理动画实验室';
      const tabs = MATH_LAB_PRESETS.map((pr, i) => `<button type="button" class="lab-tab ${i === idx ? 'active' : ''}" data-action="drill-jump" data-idx="${i}">${esc(pr.label)}</button>`).join('');
      body = `<div class="lab-tabs">${tabs}</div>${PRACTICE_MOD.renderMathAnimHtml(item.anim, getMathAnimStep(), { hideAnswer: false, isPlaying: getMathAnimPlaying() })}`;
    } else if (getDrillModal().type === 'en_speak') {
      title = `英语口语跟读角（${idx + 1}/${items.length}）`;
      body = PRACTICE_MOD.renderSpeakStageHtml(item, getSpeakState());
    } else if (getDrillModal().type === 'en_trace') {
      title = `英语四线三格写字（${idx + 1}/${items.length}）`;
      body = renderTraceWidget({ mode: 'fourline', target: item.target, zh: item.zh, tip: '对齐第三条红基线，写出规范英文字母！' });
    }

    return `
      <div class="overlay-backdrop" data-action="close-drill-bg">
        <div class="modal-box drill-modal">
          <div class="drill-head">
            <h2>${title}</h2>
            <div class="drill-head-actions">
              <button type="button" class="btn-revisit-brief" data-action="drill-briefing">再看简报</button>
              <button class="icon-btn" data-action="close-drill" aria-label="关闭">${icon('close', 15)}</button>
            </div>
          </div>
          ${body}
          <div class="drill-foot">
            <button class="btn-secondary btn-sm" data-action="drill-prev">${icon('chevronLeft', 14)} 上一个</button>
            <button class="btn-primary btn-sm" data-action="drill-next">下一个 ${icon('chevronRight', 14)}</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderSkinsModal() {
    if (!getSkinModalOpen()) return '';
    const current = getAllSkins();
    const rows = SKIN_SLOTS.map((meta) => {
      const src = current[meta.slot];
      return `
        <div class="skin-slot-card">
          <div class="skin-preview-box">
            ${
              src
                ? `<img src="${esc(src)}" alt="${esc(meta.title)}" class="skin-preview-img" />`
                : `<span class="skin-placeholder">${icon('layers', 22)}</span>`
            }
          </div>
          <div class="skin-slot-info">
            <div class="skin-slot-title">${esc(meta.title)}</div>
            <div class="skin-slot-sub">${esc(meta.subtitle)}</div>
            <div class="skin-slot-usage">${esc(meta.usage)} · ${src ? '已挂载自定义贴图' : '默认战术矢量'}</div>
            <div class="skin-slot-actions">
              <label class="btn-secondary btn-sm skin-upload-btn">
                ${icon('upload', 13)} 选择本地图片
                <input type="file" accept="image/*" data-skin-upload="${meta.slot}" hidden />
              </label>
              ${
                src
                  ? `<button type="button" class="btn-ghost btn-sm" data-action="reset-skin" data-slot="${meta.slot}">${icon('trash', 13)} 恢复默认</button>`
                  : ''
              }
            </div>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="overlay-backdrop" data-action="close-skins-bg">
        <div class="modal-box skins-modal">
          <div class="drill-head">
            <h2>${icon('layers', 18)} 本地自定义皮肤挂载槽</h2>
            <button class="icon-btn" data-action="close-skins" aria-label="关闭">${icon('close', 15)}</button>
          </div>
          <p class="skin-modal-desc">所有图片均在本地浏览器自动压缩至 256px 以内并保存至 localStorage，零服务端上传。</p>
          <div class="skin-slots-list">${rows}</div>
          <div class="btn-row" style="justify-content:space-between;margin-top:14px;">
            <button type="button" class="btn-ghost btn-sm" data-action="reset-all-skins">全部恢复默认</button>
            <button type="button" class="btn-primary btn-sm" data-action="close-skins">完成</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderPosterModal() {
    const dataUrl = getPosterDataUrl();
    if (!dataUrl) return '';
    const title = getPosterTitle() || '战术战报档案';
    const filename = `yangcheng-report-${Date.now()}.png`;
    return `
      <div class="overlay-backdrop" data-action="close-poster-bg">
        <div class="modal-box poster-modal">
          <div class="drill-head">
            <h2>${icon('chart', 18)} ${esc(title)}（900×1200）</h2>
            <button class="icon-btn" data-action="close-poster" aria-label="关闭">${icon('close', 15)}</button>
          </div>
          <div class="poster-preview-wrap">
            <img src="${dataUrl}" alt="${esc(title)}" class="poster-preview-img" />
          </div>
          <div class="btn-row" style="justify-content:space-between;margin-top:12px;">
            <button type="button" class="btn-secondary btn-sm" data-action="close-poster">关闭</button>
            <a class="btn-primary btn-sm poster-dl-link" href="${dataUrl}" download="${filename}">${icon('download', 15)} 下载战报 PNG</a>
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
    const vis = getCardVisualMeta(DATA, card);
    return `<div class="overlay-backdrop" data-action="close-inspect-bg">
      <div class="inspect-modal rarity-${card.rarity}" id="inspect-card-stage" data-tilt-stage>
        <div class="inspect-glare" id="inspect-glare" data-tilt-glare></div>
        <div class="inspect-poster-frame">
          <img class="inspect-poster-img" src="${esc(vis.poster)}" alt="${esc(card.name)}" style="filter:${vis.filter};" />
          <div class="inspect-top">
            <span class="rarity-pill r-${card.rarity}">${rMeta.label} · ${rMeta.name}</span>
            <span class="inspect-series">${vis.num} ${ser ? esc(ser.short) : ''}</span>
          </div>
          <div class="inspect-poster-scrim">
            <h2 class="inspect-name">${esc(card.name)}</h2>
            <div class="inspect-title">${esc(card.title)}</div>
          </div>
        </div>
        <p class="inspect-flavor">${esc(card.flavor)}</p>
        <div class="inspect-foot">
          <span class="pill tabular">已拥有 ×${count}</span>
          <button class="btn-primary btn-sm" data-action="close-inspect">收好卡牌</button>
        </div>
      </div>
    </div>`;
  }

  function renderOperatorInspectModal() {
    const role = getInspectOperatorRole && getInspectOperatorRole();
    if (!role) return '';
    const member = getSquadMember(role as SquadRole);
    const src = getCharacterCardUrl(member.role);
    return `<div class="overlay-backdrop" data-action="close-operator-bg">
      <div class="operator-inspect-modal role-${member.role}" id="inspect-operator-stage" data-tilt-stage style="--sq-accent:${member.accent};" role="dialog" aria-modal="true" aria-label="${esc(member.name)} ${esc(member.callsign)} 干员档案">
        <div class="inspect-glare" id="inspect-operator-glare" data-tilt-glare></div>
        <div class="op-inspect-poster">
          <img class="op-inspect-img" src="${esc(src)}" alt="${esc(member.name)} ${esc(member.callsign)}" />
          <div class="op-inspect-top">
            <span class="op-code-pill">${esc(member.code)} // DELTA</span>
            <button type="button" class="op-close-btn" data-action="close-operator" aria-label="关闭档案">${icon('close', 16)}</button>
          </div>
          <div class="op-inspect-scrim">
            <div class="op-inspect-call">${esc(member.callsign)}</div>
            <h2 class="op-inspect-name">${esc(member.name)}</h2>
            <div class="op-inspect-role">${esc(member.title)}</div>
          </div>
        </div>
        <div class="op-inspect-body">
          <div class="op-specialty-pill">${icon('crosshair', 13)} ${esc(member.specialty)}</div>
          <p class="op-inspect-desc">${esc(member.desc)}</p>
          <div class="op-inspect-foot">
            <span class="op-drag-hint">移动鼠标 / 拖动倾斜预览</span>
            <button type="button" class="btn-primary btn-sm" data-action="close-operator">关闭档案</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function renderAudioModal(state) {
    const p = state.progress;
    const a = p.audioSettings || {};
    const zhVoices = rankVoices(true);
    const enVoices = rankVoices(false);
    const zhOptions = [`<option value="" ${!a.zhVoiceURI ? 'selected' : ''}>智能优选中文</option>`, ...zhVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.zhVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)].join('');
    const enOptions = [`<option value="" ${!a.enVoiceURI ? 'selected' : ''}>智能优选英语</option>`, ...enVoices.map((v) => `<option value="${esc(v.voiceURI)}" ${a.enVoiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`)].join('');
    const speedBtns = [{ id: 'slow', label: '慢速' }, { id: 'normal', label: '正常' }, { id: 'brisk', label: '轻快' }]
      .map((sp) => `<button class="speed-btn ${a.speed === sp.id ? 'active' : ''}" data-action="set-speed" data-speed="${sp.id}">${sp.label}</button>`).join('');

    return `<div class="overlay-backdrop" data-action="close-audio-bg"><div class="modal-box audio-modal">
      <div class="drill-head">
        <h2>${icon('headphones', 18)} 配音与音效设置</h2>
        <button class="icon-btn" data-action="close-audio" aria-label="关闭">${icon('close', 15)}</button>
      </div>
      <div class="audio-field"><label>中文朗读音色（${zhVoices.length} 个）</label><div class="voice-row"><select id="sel-zh-voice" data-change="zh-voice">${zhOptions}</select><button class="icon-btn" data-action="test-zh-voice">${icon('play', 13)} 试听</button></div></div>
      <div class="audio-field"><label>英语朗读音色（${enVoices.length} 个）</label><div class="voice-row"><select id="sel-en-voice" data-change="en-voice">${enOptions}</select><button class="icon-btn" data-action="test-en-voice">${icon('play', 13)} 试听</button></div></div>
      <div class="audio-field"><label>朗读语速</label><div class="speed-group">${speedBtns}</div></div>
      <div class="toggle-list">
        <button class="toggle-row" data-action="toggle-sound" aria-pressed="${p.soundOn}"><span>游戏音效（命中、护盾和结算）</span><span class="switch ${p.soundOn ? 'on' : ''}">${p.soundOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-speech" aria-pressed="${p.speechOn}"><span>中文语音提示（题目、选项和得分）</span><span class="switch ${p.speechOn ? 'on' : ''}">${p.speechOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-praise"><span>答对语音夸奖与鼓励</span><span class="switch ${a.praiseVoiceOn !== false ? 'on' : ''}">${a.praiseVoiceOn !== false ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-npc"><span>NPC 战术通信提示</span><span class="switch ${a.npcEnabled !== false ? 'on' : ''}">${a.npcEnabled !== false ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-bgm"><span>轻快背景节奏</span><span class="switch ${a.bgmOn ? 'on' : ''}">${a.bgmOn ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-reduce-motion"><span>减弱动态与震动</span><span class="switch ${a.reduceMotion ? 'on' : ''}">${a.reduceMotion ? '开' : '关'}</span></button>
        <button class="toggle-row" data-action="toggle-reduce-flash"><span>减弱闪烁保护视力</span><span class="switch ${a.reduceFlash ? 'on' : ''}">${a.reduceFlash ? '开' : '关'}</span></button>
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
    return `<div class="overlay-backdrop"><div class="modal-box" style="text-align:center;"><h2>战局已暂停</h2><p style="font-size:14px;color:var(--gz-sub);margin:0 0 16px;">进度已自动保存，随时回来继续。</p><div class="btn-row"><button class="btn-primary" data-action="resume">${icon('play', 14)} 继续战斗</button><button class="btn-secondary" data-action="go-home">回首页（保留进度）</button></div></div></div>`;
  }

  function renderParentModal(state) {
    const p = state.progress;
    const rate = (sub) => { const s = p.bySubject[sub]; return !s || !s.answered ? '暂无' : `${Math.round((s.correct / s.answered) * 100)}%（${s.correct}/${s.answered}）`; };
    const weakHtml = p.weakSpots.length ? p.weakSpots.map((w) => `<span class="weak-chip">${esc(w.topic)} ×${w.count}</span>`).join('') : '<span style="font-size:13px;color:#10B981;font-weight:700;">目前没有薄弱知识点</span>';
    const doneUnits = Object.values(p.unitStats || {}).filter((u) => u.stars >= 1).length;
    return `<div class="overlay-backdrop" data-action="close-parent-bg"><div class="modal-box">
      <div class="drill-head">
        <h2>${icon('chart', 18)} 家长学习统计看板</h2>
        <button class="icon-btn" data-action="close-parent" aria-label="关闭">${icon('close', 15)}</button>
      </div>
      <div class="parent-stat-row tabular"><span>今日答题</span><span>${p.today.correct} / ${p.today.answered} 题</span></div>
      <div class="parent-stat-row tabular"><span>累计总星星</span><span>${p.totalStars} 星（最高连对 ${p.bestStreak}）</span></div>
      <div class="parent-stat-row tabular"><span>闯关币 / 卡册</span><span>${p.coins} 币 · ${ownedCardCount(p)}/${DATA.CARDS.length}</span></div>
      <div class="parent-stat-row tabular"><span>已点亮单元</span><span>${doneUnits} / ${DATA.UNITS.length} 单元（默认 ${p.practiceLength || 12}题/局）</span></div>
      <div class="parent-stat-row tabular"><span>语文（新统编版）</span><span>${rate('cn')}</span></div>
      <div class="parent-stat-row tabular"><span>数学（新人教版）</span><span>${rate('math')}</span></div>
      <div class="parent-stat-row tabular"><span>英语（广州口语）</span><span>${rate('en')}</span></div>
      <div class="section-label" style="margin:12px 0 4px;">待巩固知识点</div>
      <div style="margin-bottom:12px;">${weakHtml}</div>
      <div style="font-size:12px;color:var(--gz-sub);margin-bottom:12px;">注：英语下册 Unit 1–6 目录已于 2026-12-23 联网核实（见 design/curriculum-v2.md）。</div>
      <div class="btn-row" style="justify-content:space-between;"><button class="btn-secondary" style="color:#FCA5A5;border-color:#EF4444;" data-action="reset-all">清空全部进度</button><button class="btn-primary btn-sm" data-action="close-parent">关闭</button></div>
    </div></div>`;
  }

  return { getDrillItems, renderDrillModal, renderSkinsModal, renderPosterModal, renderInspectModal, renderOperatorInspectModal, renderAudioModal, renderPausedModal, renderParentModal };
}
