// @ts-nocheck
/**
 * 《羊城超能特训营 · 知识大乱斗》v7 主控制器
 * - Vite + TypeScript + 模块化 src/ 架构
 * - 完整保留 v6 全部核心教学/闯关/NPC/32张全息盲盒/手写描红/口语跟读/7大数学动画
 * - 新增 3 款按需懒加载 2D / 3D 街机大挑战（Phaser 3 × 2 + Three.js WebGL 3D × 1）
 */
import { DATA } from '../curriculum/data.ts';
import { CARDS_API as CARDS_MOD } from '../cards/cards.ts';
import { ENGINE_API as ENGINE_MOD } from '../curriculum/engine.ts';
import { PRACTICE_API as PRACTICE_MOD } from '../practice/practice.ts';
import { BATTLE_FX_API as BATTLE_MOD } from '../arena/battleFx.ts';
import { NPC_API as NPC_MOD } from '../npc/npc.ts';
import { createAudioController, rankVoices, refreshVoices } from '../audio/audio.ts';
import { loadSave, writeSave } from '../storage/storage.ts';
import {
  compressImageFile,
  getAllSkins,
  getSkin,
  loadSkinManifest,
  resetAllSkins,
  resetSkin,
  setSkin,
  type SkinSlot,
} from '../storage/skins.ts';
import { renderSquadPortraitHtml } from '../characters/squad.ts';
import {
  WEAPON_TIERS,
  applyOperatorSelection,
  applyStarterPack,
  buildActiveMissionForBoss,
  buildActiveMissionForExam,
  buildActiveMissionForSide,
  getBurstBonusSec,
  getChapterDef,
  getOperatorPerk,
  pickEliminationIndex,
  reviveFromZero,
  useSupply,
  type ChapterId,
  type OperatorId,
  type SideMissionId,
  type StarterPackKind,
  type SupplyKind,
} from '../campaign/campaign.ts';
import { renderOperatorPickerModal, renderStarterPackModal } from './campaign.ts';
import { icon } from './icons.ts';
import { generateBattleReportPoster, type BattleReportData } from './poster.ts';
import {
  esc,
  MODE_META,
  RARITY_META,
  MATH_LAB_PRESETS,
  starsText,
  sumStats,
  createConfettiController,
} from './dom.ts';
import {
  svgMascot,
  svgClock,
  svgShape3D,
  svgShape2D,
  svgCroc,
  svgMathPosition,
  svgRoomPrep,
} from './svg.ts';
import { createNavViews } from './nav.ts';
import { createQuizViews } from './quiz.ts';
import { createAlbumViews } from './album.ts';
import { createModalViews } from './modals.ts';
import { createArcadeManager } from './arcade.ts';

export function bootApp() {
  const saved = loadSave();
  const engine = ENGINE_MOD.createGameEngine(DATA, {
    progress: saved && saved.progress ? saved.progress : undefined,
    seed: saved && typeof saved.seed === 'number' ? saved.seed : (Date.now() & 0xffffff),
  });

  const audio = createAudioController(() => engine.getState().progress);
  const {
    speak,
    sfxTap,
    sfxLaserCharge,
    sfxSpeedWhoosh,
    sfxShieldBlock,
    sfxCorrect,
    sfxWrong,
    sfxFanfare,
    sfxPackRiser,
    sfxFoilRip,
    sfxCardFlip,
    sfxDuplicate,
    sfxReveal,
    syncBgm,
  } = audio;

  const confetti = createConfettiController();
  const launchConfetti = (count?: number, colors?: string[]) => confetti.launch(count, colors);

  let pendingResumeSnapshot =
    saved &&
    saved.activeRun &&
    Array.isArray(saved.activeRun.deck) &&
    saved.activeRun.index < saved.activeRun.deck.length
      ? saved
      : null;

  // UI 状态
  let navStep = 'grade'; // grade | semester | subject | units
  let overlayPage: string | null = null; // null | 'gacha' | 'album'
  let lessonView: any = null;
  let drillModal: any = null;
  let parentModalOpen = false;
  let audioModalOpen = false;
  let skinModalOpen = false;
  let posterDataUrl = '';
  let posterTitle = '';
  let albumFilter = 'all';
  let inspectCardId: string | null = null;
  let inspectOperatorRole: string | null = null;
  let packSession: any = null;
  const initialCampaign = engine.getState().progress.campaign;
  let operatorPickerOpen = Boolean(initialCampaign && !initialCampaign.setupDone);
  let draftOperator: OperatorId = (initialCampaign && initialCampaign.selectedOperator) || 'hero';
  // 编队确认后紧跟「出发补给三选一」；老档 normalizeCampaign 已把 starterChoice 补为 'none'，不会再弹
  let starterPickerOpen = false;
  let eliminatedIndices: number[] = [];
  let flareHint = '';
  let arenaFxOverlayTimer: number | null = null;

  // Per-question interactive states
  let make10Moved = 0;
  let lastQuestionId = '';
  let blendState = { tappedInit: false, tappedFinal: false, collided: false };
  let mathAnimOpen = false;
  let mathAnimStep = 0;
  let mathAnimPlaying = false;
  let mathAnimTimer: number | null = null;
  let traceHasInk = false;
  let traceShowGuide = true;
  let activeTracer: any = null;
  let speakState = { status: 'idle', transcript: '' };
  let activeRecognition: any = null;
  let speakFallbackTimer: number | null = null;
  let lessonAnimStep = 0;

  let toastText = '';
  let toastTimer: number | null = null;

  // NPC 状态
  let npcCollapsed = false;
  let npcShuffleSeed = 0;
  let npcLastContextKey = '';
  let npcCurrentLine: any = null;
  let npcAnimateNext = false;

  const badgeById = (id: string) => DATA.BALANCE.badges.find((b: any) => b.id === id);
  const unitById = (id: string) => DATA.UNITS.find((u: any) => u.id === id);
  const cardById = (id: string) => DATA.CARDS.find((c: any) => c.id === id);
  const seriesById = (id: string) => DATA.CARD_SERIES.find((s: any) => s.id === id);
  const semById = (id: string) => DATA.SEMESTERS.find((s: any) => s.id === id);
  const subjById = (id: string) => DATA.SUBJECTS.find((s: any) => s.id === id);
  const ownedCardCount = (p: any) =>
    DATA.CARDS.filter((c: any) => (p.cards && p.cards[c.id]) > 0).length;
  const persist = () => writeSave(engine.serialize());

  function isNpcEnabled() {
    const a = engine.getState().progress.audioSettings || {};
    return Boolean(NPC_MOD) && a.npcEnabled !== false;
  }

  function stripNpcDecor(str: string) {
    return String(str || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
  }

  function resolveNpcPayload(state: any) {
    if (overlayPage === 'gacha') return { category: 'gachaOpen', subKey: '', contextKey: 'gachaOpen' };
    if (lessonView) {
      const sub = lessonView.step === 'method' ? 'method' : 'principle';
      return { category: 'lesson', subKey: sub, contextKey: `lesson:${lessonView.unitId}:${sub}` };
    }
    if (state.phase === 'ready') {
      return { category: 'nav', subKey: navStep || 'grade', contextKey: `nav:${navStep || 'grade'}` };
    }
    if ((state.phase === 'playing' || state.phase === 'paused') && state.run) {
      const r = state.run;
      const q = r.currentQuestion;
      const fb = r.lastFeedback;
      if (fb) {
        if (!fb.correct) return { category: 'wrong', subKey: '', contextKey: `fb:${q ? q.id : r.index}:wrong` };
        if (q && q.kind === 'en_speak') return { category: 'speakDone', subKey: '', contextKey: `fb:${q.id}:speakDone` };
        if (fb.streak >= 2) return { category: 'combo', subKey: fb.streak, contextKey: `fb:${q ? q.id : r.index}:combo${fb.streak}` };
        return { category: 'correct', subKey: '', contextKey: `fb:${q ? q.id : r.index}:ok` };
      }
      if (q && (q.kind === 'cn_trace' || q.kind === 'en_trace') && traceHasInk) {
        return { category: 'traceReady', subKey: '', contextKey: `q:${q.id}:traceReady` };
      }
      if (r.total > 1 && r.index + 1 >= r.total) {
        return { category: 'lastQuestion', subKey: '', contextKey: `q:${q ? q.id : r.index}:last` };
      }
      const hintKey = NPC_MOD.mapQuestionToHintKey(q);
      return { category: 'hint', subKey: hintKey, contextKey: `q:${q ? q.id : r.index}:${hintKey}` };
    }
    if (state.phase === 'settled') {
      const mRes = state.run && state.run.summary && state.run.summary.missionResolution;
      if (mRes && !mRes.passed) {
        return { category: 'wrong', subKey: '', contextKey: `settled_fail:${state.run ? state.run.id : '0'}` };
      }
      return { category: 'victory', subKey: '', contextKey: `settled:${state.run ? state.run.id : '0'}` };
    }
    return { category: 'nav', subKey: 'grade', contextKey: 'nav:grade' };
  }

  function renderNpcForView(state: any, variant: string, uid: string) {
    if (!isNpcEnabled()) return '';
    const p = state.progress;
    const payload = resolveNpcPayload(state);
    if (payload.contextKey !== npcLastContextKey) {
      npcLastContextKey = payload.contextKey;
      npcAnimateNext = true;
      npcCurrentLine = NPC_MOD.pickLine(payload.category, payload.subKey, npcShuffleSeed);
    } else if (!npcCurrentLine) {
      npcCurrentLine = NPC_MOD.pickLine(payload.category, payload.subKey, npcShuffleSeed);
    }
    const animate = npcAnimateNext;
    npcAnimateNext = false;
    const badgeCls =
      payload.category === 'lastQuestion'
        ? 'warn'
        : payload.category === 'combo' || payload.category === 'correct' || payload.category === 'victory'
          ? 'hot'
          : payload.category === 'wrong'
            ? 'encourage'
            : '';
    return NPC_MOD.renderNpcBarHtml({
      themeId: 'delta',
      expr: npcCurrentLine.expr,
      badge: npcCurrentLine.badge,
      badgeCls,
      text: npcCurrentLine.text,
      collapsed: npcCollapsed,
      variant: variant || 'bar',
      animate,
      uid: uid || payload.category,
    });
  }

  const battleThemes = DATA.BATTLE_THEMES || [];
  const themeById = (id: string) => battleThemes.find((t: any) => t.id === id) || battleThemes[0];

  // Persistent DOM scaffolding
  const appEl = document.getElementById('app')!;
  const topbarDock = document.createElement('div');
  topbarDock.id = 'topbar-dock';
  const battleDock = document.createElement('div');
  battleDock.id = 'battle-dock';
  battleDock.className = 'battle-dock hidden';
  battleDock.innerHTML = `
    <div class="arena-canvas-wrap" data-fx="idle" data-boss-defeated="0">
      <img class="arena-bg-img" src="./characters/outpost-bg.webp" alt="" aria-hidden="true" loading="eager" decoding="sync" />
      <div class="arena-scrim" aria-hidden="true"></div>
      <div class="arena-units-layer">
        <div class="arena-unit is-hero" id="arena-unit-hero">
          <div class="arena-unit-frame">
            <img class="arena-unit-img" id="arena-hero-img" src="./characters/hero.webp" alt="苍鹰 KESTREL" loading="eager" decoding="sync" />
            <span class="arena-unit-corner tl"></span><span class="arena-unit-corner tr"></span>
            <span class="arena-unit-corner bl"></span><span class="arena-unit-corner br"></span>
          </div>
          <div id="hero-skin-badge" class="hero-skin-badge">KESTREL · 苍鹰</div>
        </div>
        <div class="arena-unit is-boss" id="arena-unit-boss">
          <div class="arena-unit-frame">
            <img class="arena-unit-img" id="arena-boss-img" src="./characters/target.webp" alt="铁隼 IRONHAWK" loading="eager" decoding="sync" />
            <span class="arena-unit-corner tl"></span><span class="arena-unit-corner tr"></span>
            <span class="arena-unit-corner bl"></span><span class="arena-unit-corner br"></span>
          </div>
          <div class="arena-unit-label is-boss" id="arena-boss-label">IRONHAWK · 铁隼</div>
        </div>
      </div>
      <div id="arena-fx-overlay" class="arena-fx-overlay" aria-hidden="true"></div>
      <div id="arena-boss-phase-tag" class="arena-boss-phase-tag hidden" aria-hidden="true">PHASE II // SHIELD</div>
      <canvas id="battle-canvas" aria-label="三角洲战术雷达视窗"></canvas>
      <div id="danmaku-layer" class="danmaku-layer" aria-hidden="true"></div>
    </div>
    <div id="battle-theme-bar" class="delta-mission-strip" aria-label="三角洲特训小队状态"></div>
  `;
  const appBody = document.createElement('div');
  appBody.id = 'app-body';
  appEl.innerHTML = '';
  appEl.appendChild(topbarDock);
  appEl.appendChild(battleDock);
  appEl.appendChild(appBody);

  const battleCanvasEl = document.getElementById('battle-canvas');
  const heroSkinBadgeEl = document.getElementById('hero-skin-badge');
  const danmakuLayerEl = document.getElementById('danmaku-layer');
  const battleThemeBarEl = document.getElementById('battle-theme-bar')!;
  let battleFX: any = null;
  let lastRenderedThemeBar = '';

  function triggerArenaOverlay(kind: 'flare' | 'heal') {
    const el = document.getElementById('arena-fx-overlay');
    if (!el) return;
    el.classList.remove('is-flare', 'is-heal');
    void el.offsetWidth;
    el.classList.add(kind === 'flare' ? 'is-flare' : 'is-heal');
    if (arenaFxOverlayTimer) window.clearTimeout(arenaFxOverlayTimer);
    arenaFxOverlayTimer = window.setTimeout(() => {
      el.classList.remove('is-flare', 'is-heal');
      arenaFxOverlayTimer = null;
    }, 1450);
  }

  function syncHeroSkinBadge() {
    const st = engine.getState();
    const campaign = st.progress.campaign;
    const op = getOperatorPerk(campaign ? campaign.selectedOperator : 'hero');
    const mission = st.run && st.run.mission;
    const heroImg = document.getElementById('arena-hero-img') as HTMLImageElement | null;
    const bossImg = document.getElementById('arena-boss-img') as HTMLImageElement | null;
    const bossLbl = document.getElementById('arena-boss-label');
    const phaseTag = document.getElementById('arena-boss-phase-tag');

    // Chapter color grading
    if (mission && mission.chapterId) {
      battleDock.dataset.chapter = mission.chapterId;
    } else if (battleDock.dataset.chapter) {
      delete battleDock.dataset.chapter;
    }

    const customHero = op.id === 'hero' ? getSkin('hero') : '';
    const customBoss = getSkin('target');
    if (heroImg) {
      const targetSrc = customHero || op.portraitFile;
      if (heroImg.getAttribute('src') !== targetSrc) heroImg.setAttribute('src', targetSrc);
      heroImg.setAttribute('alt', `${op.name} ${op.callsign}`);
    }
    if (bossImg) {
      const isBossMission = mission && mission.type === 'chapter_boss' && mission.bossImg;
      const targetSrc = isBossMission ? mission.bossImg : (customBoss || './characters/target.webp');
      if (bossImg.getAttribute('src') !== targetSrc) bossImg.setAttribute('src', targetSrc);
      bossImg.setAttribute('alt', isBossMission ? (mission.bossName || 'Boss') : '铁隼 IRONHAWK');
    }
    if (bossLbl) {
      if (mission && mission.type === 'chapter_boss') {
        bossLbl.textContent = `${mission.bossName} · ${mission.bossHp ?? 0}/${mission.bossMaxHp ?? 100}`;
      } else if (mission) {
        bossLbl.textContent = mission.type === 'side' ? '补给考核靶标' : '前哨加密电台';
      } else {
        bossLbl.textContent = 'IRONHAWK · 铁隼';
      }
    }
    if (phaseTag) {
      const showP2 = Boolean(mission && mission.type === 'chapter_boss' && mission.bossPhase === 2 && (mission.bossHp ?? 0) > 0);
      phaseTag.classList.toggle('hidden', !showP2);
    }
    if (!heroSkinBadgeEl) return;
    heroSkinBadgeEl.classList.remove('hidden');
    const ammoTxt = campaign ? (campaign.ammo > 0 ? ` · ${WEAPON_TIERS[campaign.weaponLv].short}` : ' · 备用枪') : '';
    heroSkinBadgeEl.innerHTML = `<span class="hsb-dot"></span><span>${esc(op.callsign)} · ${esc(op.name)}${esc(ammoTxt)}</span>`;
  }

  function spawnDanmaku(text: string, styleCls?: string) {
    if (!danmakuLayerEl || !text) return;
    const el = document.createElement('span');
    el.className = `danmaku-item ${styleCls || ''}`;
    el.textContent = text;
    const lanes = [22, 42, 62, 78];
    const laneY = lanes[Math.floor(Math.random() * lanes.length)];
    el.style.top = `${laneY}%`;
    danmakuLayerEl.appendChild(el);
    window.setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
    while (danmakuLayerEl.children.length > 6) {
      danmakuLayerEl.removeChild(danmakuLayerEl.firstChild!);
    }
  }

  function applyThemeVars(_themeId?: string) {
    appEl.dataset.theme = 'delta';
    appEl.style.setProperty('--arena-accent', '#10B981');
    appEl.style.setProperty('--arena-accent2', '#F59E0B');
    appEl.style.setProperty('--arena-glow', 'rgba(16, 185, 129, 0.28)');
    const p = engine.getState().progress;
    const stars = p.totalStars || 0;
    const rank = stars >= 60 ? '金牌指挥官' : stars >= 30 ? '精英突击手' : stars >= 10 ? '先锋特训兵' : '新晋学员';
    const key = `${rank}_${p.semester}_${p.subject}`;
    if (lastRenderedThemeBar !== key) {
      lastRenderedThemeBar = key;
      const semLabel = p.semester === '1B' ? '一下' : '一上';
      battleThemeBarEl.innerHTML = `
        <div class="dms-left">
          ${renderSquadPortraitHtml('hero', { size: 28, shape: 'circle', uid: 'dms_hero', alt: '苍鹰' })}
          <span class="dms-tag">DELTA // ${esc(rank)}</span>
        </div>
        <div class="dms-mid tabular">战区：一年级${semLabel} · 答对解锁 10 秒爽玩</div>
        <div class="dms-right">
          ${renderSquadPortraitHtml('runner', { size: 24, shape: 'circle', uid: 'dms_run', alt: '疾风' })}
          ${renderSquadPortraitHtml('target', { size: 24, shape: 'circle', uid: 'dms_tgt', alt: '铁隼' })}
        </div>`;
    }
  }

  function ensureBattleFX() {
    if (!BATTLE_MOD || !battleCanvasEl) return null;
    const tId = engine.getState().progress.battleTheme || 'delta';
    const t = themeById(tId);
    if (!battleFX) {
      battleFX = BATTLE_MOD.createBattleFX(battleCanvasEl, {
        theme: tId,
        heroName: t ? t.heroName : '暗影特战先锋',
        bossName: t ? t.bossName : '重装机甲卫兵',
      });
    }
    return battleFX;
  }

  // Forward-declared arcade manager
  const arcade = createArcadeManager({
    getProgress: () => engine.getState().progress,
    commitProgress: (next) => engine.commitProgress(next),
    persist,
    audio,
    onRender: () => render(),
    onConfetti: launchConfetti,
    onToast: showToast,
  });

  function syncBattleVisibility(state: any) {
    applyThemeVars('delta');
    if (arcade.state.open) {
      battleDock.classList.add('hidden');
      return;
    }
    const isHomePreview = !overlayPage && !drillModal && !lessonView && state.phase === 'ready' && navStep === 'grade';
    const isBattleActive =
      !overlayPage &&
      !drillModal &&
      (Boolean(lessonView) || state.phase === 'playing' || state.phase === 'paused' || state.phase === 'settled');
    const show = isHomePreview || isBattleActive;
    battleDock.classList.toggle('hidden', !show);
    battleDock.classList.toggle('is-preview', isHomePreview);
    // 窄屏答题中折叠战斗视窗（CSS 控制），让首个选项落在 390x844 首屏内；出反馈后恢复
    battleDock.classList.toggle(
      'is-answering',
      show && !isHomePreview && state.phase === 'playing' && !state.run?.lastFeedback
    );
    if (show) {
      const fx = ensureBattleFX();
      if (fx) {
        fx.resize();
        const campaign = state.progress.campaign;
        const op = getOperatorPerk(campaign ? campaign.selectedOperator : 'hero');
        const mission = state.run && state.run.mission;
        const enemyName = mission && mission.type === 'chapter_boss'
          ? (mission.bossName || 'Boss')
          : '铁隼靶机';
        fx.setNames && fx.setNames(op.name, enemyName);
      }
      if (state.phase === 'playing' && state.run) {
        const campaign = state.progress.campaign;
        const heroHpPct = campaign ? Math.round((campaign.hp / Math.max(1, campaign.maxHp)) * 100) : 100;
        const bossHpPct = state.run.mission && state.run.mission.type === 'chapter_boss'
          ? Math.max(0, Math.round(((state.run.mission.bossHp ?? 0) / Math.max(1, state.run.mission.bossMaxHp ?? 100)) * 100))
          : Math.max(0, 100 - Math.round((state.run.correct / Math.max(1, state.run.total)) * 100));
        fx && fx.setVitals(heroHpPct, bossHpPct);
      } else if (state.phase === 'settled') {
        const campaign = state.progress.campaign;
        const heroHpPct = campaign ? Math.round((campaign.hp / Math.max(1, campaign.maxHp)) * 100) : 100;
        const won = state.run && state.run.summary && state.run.summary.missionResolution
          ? state.run.summary.missionResolution.passed
          : true;
        fx && fx.setVitals(heroHpPct, won ? 0 : 40);
      } else {
        const campaign = state.progress.campaign;
        const heroHpPct = campaign ? Math.round((campaign.hp / Math.max(1, campaign.maxHp)) * 100) : 100;
        fx && fx.setVitals(heroHpPct, 100);
      }
    }
  }

  function clearTimers() {
    if (mathAnimTimer) {
      window.clearInterval(mathAnimTimer);
      mathAnimTimer = null;
    }
    mathAnimPlaying = false;
  }

  function cleanupSpeechRec() {
    if (speakFallbackTimer) {
      window.clearTimeout(speakFallbackTimer);
      speakFallbackTimer = null;
    }
    if (activeRecognition) {
      try {
        activeRecognition.abort();
      } catch {}
      activeRecognition = null;
    }
  }

  function destroyActiveTracer() {
    if (activeTracer) {
      activeTracer.destroy();
      activeTracer = null;
    }
  }

  function clearToast() {
    toastText = '';
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
  }

  function showToast(msg: string) {
    toastText = msg;
    if (toastTimer) window.clearTimeout(toastTimer);
    render();
    toastTimer = window.setTimeout(() => {
      toastText = '';
      toastTimer = null;
      render();
    }, 2600);
  }

  function startMathAnimAutoPlay() {
    clearTimers();
    mathAnimStep = 0;
    mathAnimPlaying = true;
    render();
    mathAnimTimer = window.setInterval(() => {
      mathAnimStep += 1;
      if (mathAnimStep >= 2) {
        mathAnimStep = 2;
        clearTimers();
      }
      render();
    }, 1100);
  }

  // Instantiate modular UI view renderers
  const navViews = createNavViews({
    DATA,
    PRACTICE_MOD,
    MATH_LAB_PRESETS,
    engine,
    esc,
    sumStats,
    starsText,
    semById,
    subjById,
    ownedCardCount,
    svgMascot,
    svgClock,
    svgShape3D,
    svgShape2D,
    svgCroc,
    svgMathPosition,
    svgRoomPrep,
    renderNpcForView,
    getPendingResume: () => pendingResumeSnapshot,
    getLessonView: () => lessonView,
    getLessonAnimStep: () => lessonAnimStep,
    getBlendState: () => blendState,
  });

  const quizViews = createQuizViews({
    DATA,
    PRACTICE_MOD,
    engine,
    esc,
    unitById,
    badgeById,
    themeById,
    starsText,
    MODE_META,
    svgClock,
    svgShape3D,
    svgShape2D,
    svgCroc,
    svgMathPosition,
    svgRoomPrep,
    renderNpcForView,
    renderLessonStepper: navViews.renderLessonStepper,
    getMathAnimStep: () => mathAnimStep,
    getMathAnimOpen: () => mathAnimOpen,
    getMathAnimPlaying: () => mathAnimPlaying,
    getSpeakState: () => speakState,
    getBlendState: () => blendState,
    getMake10Moved: () => make10Moved,
    getTraceHasInk: () => traceHasInk,
    getTraceShowGuide: () => traceShowGuide,
    getEliminatedIndices: () => eliminatedIndices,
    getFlareHint: () => flareHint,
  });

  const albumViews = createAlbumViews({
    DATA,
    CARDS_MOD,
    RARITY_META,
    esc,
    cardById,
    seriesById,
    ownedCardCount,
    renderNpcForView,
    getPackSession: () => packSession,
    getAlbumFilter: () => albumFilter,
  });

  const modalViews = createModalViews({
    DATA,
    CARDS_MOD,
    PRACTICE_MOD,
    NPC_MOD,
    MATH_LAB_PRESETS,
    RARITY_META,
    engine,
    esc,
    cardById,
    seriesById,
    ownedCardCount,
    rankVoices,
    isNpcEnabled,
    renderCollectibleCard: albumViews.renderCollectibleCard,
    renderTraceWidget: quizViews.renderTraceWidget,
    getDrillModal: () => drillModal,
    getInspectCardId: () => inspectCardId,
    getInspectOperatorRole: () => inspectOperatorRole,
    getAudioModalOpen: () => audioModalOpen,
    getParentModalOpen: () => parentModalOpen,
    getSkinModalOpen: () => skinModalOpen,
    getPosterDataUrl: () => posterDataUrl,
    getPosterTitle: () => posterTitle,
    getNpcShuffleSeed: () => npcShuffleSeed,
    getMathAnimStep: () => mathAnimStep,
    getMathAnimPlaying: () => mathAnimPlaying,
    getSpeakState: () => speakState,
    getBlendState: () => blendState,
    getTraceHasInk: () => traceHasInk,
    getTraceShowGuide: () => traceShowGuide,
  });

  function renderHomeRouter(state: any) {
    if (navStep === 'semester') return navViews.renderSemesterStep(state);
    if (navStep === 'subject') return navViews.renderSubjectStep(state);
    if (navStep === 'units') return navViews.renderUnitsStep(state);
    return navViews.renderGradeStep(state);
  }

  function mountTracerIfPresent(state: any) {
    destroyActiveTracer();
    const canvas = document.getElementById('trace-canvas');
    if (!canvas || !PRACTICE_MOD) return;

    let mode = 'tianzige';
    let target = '日';
    if (drillModal && (drillModal.type === 'cn_trace' || drillModal.type === 'en_trace')) {
      const items = modalViews.getDrillItems(drillModal.type);
      const item = items[((drillModal.idx % items.length) + items.length) % items.length];
      mode = drillModal.type === 'en_trace' ? 'fourline' : 'tianzige';
      target = drillModal.type === 'en_trace' ? item.target : item.char;
    } else if (state.run && state.run.currentQuestion && state.run.currentQuestion.trace) {
      mode = state.run.currentQuestion.trace.mode;
      target = state.run.currentQuestion.trace.target;
    }

    activeTracer = PRACTICE_MOD.createCanvasTracer(canvas, {
      mode,
      guide: target,
      showGuide: traceShowGuide,
      lineWidth: mode === 'fourline' ? 6.5 : 10,
      onChange(stats: any) {
        const wasReady = traceHasInk;
        traceHasInk = Boolean(stats.hasEnoughInk);
        const btn = appBody.querySelector('.btn-trace-done') as HTMLButtonElement | null;
        if (btn) {
          btn.disabled = !traceHasInk;
          btn.classList.toggle('ready', traceHasInk);
          btn.textContent = traceHasInk ? '✨ 写好啦！发射能量！' : '✍️ 请先在格子里写一写';
        }
        if (!wasReady && traceHasInk && !drillModal && isNpcEnabled()) {
          const stNow = engine.getState();
          const qNow = stNow.run && stNow.run.currentQuestion;
          if (qNow && (qNow.kind === 'cn_trace' || qNow.kind === 'en_trace')) {
            const line = NPC_MOD.pickLine('traceReady', '', npcShuffleSeed);
            npcCurrentLine = line;
            npcLastContextKey = `q:${qNow.id}:traceReady`;
            const npcEl = appBody.querySelector('.npc-bar');
            if (npcEl) {
              npcEl.outerHTML = NPC_MOD.renderNpcBarHtml({
                themeId: 'delta',
                expr: line.expr,
                badge: line.badge,
                badgeCls: 'hot',
                text: line.text,
                collapsed: npcCollapsed,
                variant: 'compact',
                animate: true,
                uid: `traceReady_${qNow.id}`,
              });
            }
          }
        }
      },
    });
  }

  function render() {
    const state = engine.getState();
    const curQ = state.run ? state.run.currentQuestion : null;
    if (!arcade.state.open && !overlayPage && !lessonView && !drillModal && curQ && curQ.id !== lastQuestionId) {
      lastQuestionId = curQ.id;
      make10Moved = 0;
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      mathAnimOpen = false;
      mathAnimStep = 0;
      clearTimers();
      traceHasInk = false;
      traceShowGuide = true;
      eliminatedIndices = [];
      flareHint = '';
      speakState = { status: 'idle', transcript: '' };
      cleanupSpeechRec();
      if (state.phase === 'playing') speak(curQ.speakText, curQ.speakLang);
    }
    if (!curQ) lastQuestionId = '';

    syncBattleVisibility(state);
    syncHeroSkinBadge();

    let body = '';
    if (arcade.state.open) body = arcade.render(state.progress.battleTheme || 'delta');
    else if (overlayPage === 'gacha') body = albumViews.renderGachaPage(state);
    else if (overlayPage === 'album') body = albumViews.renderAlbumPage(state);
    else if (lessonView) body = navViews.renderLessonTheater(state);
    else if (state.phase === 'ready') body = renderHomeRouter(state);
    else if (state.phase === 'playing' || state.phase === 'paused') body = quizViews.renderPlaying(state);
    else if (state.phase === 'settled') body = quizViews.renderSettled(state);

    if (!arcade.state.open && state.phase === 'paused' && !overlayPage && !lessonView) {
      body += modalViews.renderPausedModal();
    }
    if (drillModal) body += modalViews.renderDrillModal();
    if (packSession) body += albumViews.renderPackOpeningStage();
    if (inspectCardId) body += modalViews.renderInspectModal(state);
    if (inspectOperatorRole) body += modalViews.renderOperatorInspectModal();
    if (audioModalOpen) body += modalViews.renderAudioModal(state);
    if (parentModalOpen) body += modalViews.renderParentModal(state);
    if (skinModalOpen) body += modalViews.renderSkinsModal();
    if (operatorPickerOpen && state.progress.campaign) {
      body += renderOperatorPickerModal(state.progress.campaign, draftOperator);
    }
    if (starterPickerOpen && state.progress.campaign) {
      body += renderStarterPackModal();
    }
    if (posterDataUrl) body += modalViews.renderPosterModal();
    if (toastText) body += `<div class="toast-msg" role="status">${esc(toastText)}</div>`;

    topbarDock.innerHTML = navViews.renderTopBar(state);
    appBody.innerHTML = body;

    if (arcade.state.open) {
      destroyActiveTracer();
      arcade.mountStageIfNeeded(appBody);
    } else {
      mountTracerIfPresent(state);
    }
  }

  function fireAnswerFeedback(fb: any) {
    const a = engine.getState().progress.audioSettings || {};
    const st = engine.getState();
    const fx = ensureBattleFX();
    const th = themeById('delta');
    if (fb.correct) {
      sfxCorrect(fb.streak);
      launchConfetti(fb.streak >= 5 ? 56 : fb.comboBonus ? 40 : 22);
      const dmText = fb.streak >= 3 && th && th.hype ? th.hype[fb.streak % th.hype.length] : fb.praise;
      spawnDanmaku(dmText, fb.streak >= 5 ? 'ultimate' : fb.comboBonus ? 'combo' : 'hit');
      if (fx && st.run) {
        const campaign = st.progress.campaign;
        const heroHpPct = campaign ? Math.round((campaign.hp / Math.max(1, campaign.maxHp)) * 100) : 100;
        const hpLeft = st.run.mission && st.run.mission.type === 'chapter_boss'
          ? Math.max(0, Math.round(((st.run.mission.bossHp ?? 0) / Math.max(1, st.run.mission.bossMaxHp ?? 100)) * 100))
          : Math.max(0, 100 - Math.round((st.run.correct / Math.max(1, st.run.total)) * 100));
        fx.setVitals(heroHpPct, hpLeft);
        if (fb.bossPhaseTriggered) spawnDanmaku('Boss 进入二阶段护盾！继续射击！', 'ultimate');
        if (fb.streak >= 5) fx.trigger('ultimate', { bossHp: hpLeft });
        else if (fb.streak >= 3) fx.trigger('clash', { bossHp: hpLeft });
        else fx.trigger('attack', { bossHp: hpLeft });
      }
      if (a.praiseVoiceOn !== false) {
        const isEn = /^[A-Za-z!\s']+$/.test(fb.praise);
        speak(fb.praise, isEn ? 'en-US' : 'zh-CN');
      }
    } else {
      sfxWrong();
      spawnDanmaku(fb.praise, 'shield');
      if (fx) fx.trigger('shield');
      if (a.praiseVoiceOn !== false) {
        const isEn = /^[A-Za-z!\s'.]+$/.test(fb.praise);
        speak(fb.praise, isEn ? 'en-US' : 'zh-CN');
        // 答错讲解跟读一遍（一年级识字量有限，讲解必须有声音）
        const explainText = fb.explain || fb.hint;
        if (explainText) audio.speakQueued(explainText, 'zh-CN');
      }
    }
    const q = st.run && st.run.currentQuestion;
    if (q && q.mathAnim) startMathAnimAutoPlay();
  }

  function triggerSpeakRecord(targetText: string) {
    cleanupSpeechRec();
    const Rec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (Rec) {
      try {
        const rec = new Rec();
        activeRecognition = rec;
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 2;
        speakState = { status: 'listening', transcript: '' };
render();

        let settled = false;
        rec.onresult = (ev: any) => {
          settled = true;
          const said = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
          const scored = PRACTICE_MOD.scoreSpokenEn(targetText, said);
          if (scored.pass) {
            speakState = { status: 'success', transcript: said };
            completeSpeakPass();
          } else {
            speakState = { status: 'retry', transcript: said };
            sfxShieldBlock();
render();
          }
        };
        rec.onerror = () => {
          if (settled) return;
          settled = true;
          startSpeakFallback();
        };
        rec.onend = () => {
          activeRecognition = null;
          if (!settled) startSpeakFallback();
        };
        rec.start();
        speakFallbackTimer = window.setTimeout(() => {
          if (!settled) {
            try {
              rec.stop();
            } catch {}
            startSpeakFallback();
          }
        }, 4200);
        return;
      } catch {}
    }
    startSpeakFallback();
  }

  function startSpeakFallback() {
    cleanupSpeechRec();
    speakState = { status: 'fallback', transcript: '' };
    sfxTap();
render();
  }

  function completeSpeakPass() {
    cleanupSpeechRec();
    if (drillModal) {
      sfxCorrect(2);
      launchConfetti(22);
render();
      return;
    }
    const res = engine.submitAnswer('__PASS__');
    if (res.ok) {
      fireAnswerFeedback(res.feedback);
      persist();
render();
    }
  }

  audio.onVoicesChanged(() => {
    if (audioModalOpen) render();
  });

  // Unlock Web Audio on first user gesture (and after background resume) on mobile browsers.
  const handleGestureUnlock = () => {
    audio.unlock();
    syncBgm();
  };
  window.addEventListener('pointerdown', handleGestureUnlock, { passive: true });
  window.addEventListener('touchstart', handleGestureUnlock, { passive: true });
  window.addEventListener('keydown', handleGestureUnlock);

  // Event delegation
  appEl.addEventListener('change', (e) => {
    const fileInput = (e.target as HTMLElement).closest('[data-skin-upload]') as HTMLInputElement | null;
    if (fileInput && fileInput.files && fileInput.files[0]) {
      const slot = fileInput.dataset.skinUpload as SkinSlot;
      compressImageFile(fileInput.files[0])
        .then((dataUrl) => {
          setSkin(slot, dataUrl);
          showToast('自定义皮肤已压缩挂载');
          render();
        })
        .catch(() => {
          showToast('图片解析失败，请换一张图片');
        });
      return;
    }
    const sel = (e.target as HTMLElement).closest('[data-change]') as HTMLSelectElement | null;
    if (!sel) return;
    if (sel.dataset.change === 'zh-voice') {
      engine.updateAudioSettings({ zhVoiceURI: sel.value });
      persist();
      speak('欢迎来到羊城超能特训营！准备开黑直接封神！', 'zh-CN', true);
    } else if (sel.dataset.change === 'en-voice') {
      engine.updateAudioSettings({ enVoiceURI: sel.value });
      persist();
      speak('Awesome! Super star!', 'en-US', true);
    }
  });

  function updateTiltStage(clientX: number, clientY: number) {
    const card = appEl.querySelector('[data-tilt-stage]') as HTMLElement | null;
    const glare = appEl.querySelector('[data-tilt-glare]') as HTMLElement | null;
    if (!card || !glare) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    card.style.transform = `perspective(800px) rotateX(${((0.5 - y) * 14).toFixed(1)}deg) rotateY(${((x - 0.5) * 14).toFixed(1)}deg)`;
    glare.style.background = `radial-gradient(circle at ${(x * 100).toFixed(0)}% ${(y * 100).toFixed(0)}%, rgba(255,255,255,0.34), transparent 58%)`;
  }

  appEl.addEventListener('pointermove', (e) => updateTiltStage(e.clientX, e.clientY));
  appEl.addEventListener('touchmove', (e) => {
    const touch = e.touches && e.touches[0];
    if (touch) updateTiltStage(touch.clientX, touch.clientY);
  }, { passive: true });
  appEl.addEventListener('pointerleave', () => {
    const card = appEl.querySelector('[data-tilt-stage]') as HTMLElement | null;
    if (card) card.style.transform = '';
  });

  appEl.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
    if (!t) return;
    const action = t.dataset.action;

    // v7 Arcade Hub & Live Games
    if (action === 'open-arcade') {
      clearToast();
      clearTimers();
      cleanupSpeechRec();
      destroyActiveTracer();
      overlayPage = null;
      lessonView = null;
      drillModal = null;
      arcade.openHub({ subject: 'mix' });
      return;
    }
    if (action === 'unit-arcade') {
      e.stopPropagation();
      clearToast();
      clearTimers();
      cleanupSpeechRec();
      destroyActiveTracer();
      overlayPage = null;
      lessonView = null;
      drillModal = null;
      const u = unitById(t.dataset.unit || '');
      arcade.selectGame(t.dataset.game as any, {
        subject: (t.dataset.subj as any) || (u ? u.subject : 'mix'),
        unitId: t.dataset.unit || null,
        unitLabel: u ? u.shortTitle || u.title : '单元特训',
      });
      return;
    }
    if (action === 'arcade-close') {
      arcade.closeAll();
      return;
    }
    if (action === 'arcade-back-hub') {
      arcade.exitGame(true);
      return;
    }
    if (action === 'arcade-subj') {
      arcade.setSubject((t.dataset.subj as any) || 'mix');
      return;
    }
    if (action === 'arcade-pick') {
      arcade.selectGame(t.dataset.game as any);
      return;
    }
    if (action === 'arcade-start' || action === 'arcade-replay') {
      arcade.startPlay();
      return;
    }
    if (action === 'arcade-skip-intro') {
      arcade.skipIntro();
      return;
    }
    if (action === 'arcade-brief') {
      arcade.reopenBriefing();
      return;
    }
    if (action === 'start-burst') {
      const gameId = (t.dataset.game || 'eggy_runner') as any;
      clearTimers();
      cleanupSpeechRec();
      destroyActiveTracer();
      const campaignNow = engine.getState().progress.campaign;
      const bonusSec = campaignNow ? getBurstBonusSec(campaignNow) : 0;
      arcade.startBurst(gameId, {
        durationSec: 10 + bonusSec,
        onFinish: () => {
          const s = engine.nextQuestion();
          if (s.phase === 'settled') {
            const passed = !s.run?.summary?.missionResolution || s.run.summary.missionResolution.passed;
            if (passed) {
              sfxFanfare();
              launchConfetti(60);
              const fx = ensureBattleFX();
              if (fx) fx.trigger('victory', { bossHp: 0 });
              spawnDanmaku('全场MVP！快领空投档案！', 'ultimate');
            }
          }
          persist();
          render();
        },
      });
      return;
    }
    if (action === 'burst-skip') {
      arcade.finishBurstNow();
      return;
    }
    if (action === 'arcade-exit') {
      if (arcade.state.burstMode) arcade.finishBurstNow();
      else arcade.exitGame(true);
      return;
    }
    if (action === 'arcade-lane') {
      const l = Number(t.dataset.lane);
      if (l === 0 || l === 1 || l === 2) arcade.setLane(l);
      return;
    }
    if (action === 'arcade-special') {
      arcade.triggerSpecial();
      return;
    }
    if (action === 'arcade-speak') {
      arcade.speakCurrent();
      return;
    }

    if (action === 'close-parent-bg') {
      if (e.target === t) { parentModalOpen = false; render(); }
      return;
    }
    if (action === 'close-audio-bg') {
      if (e.target === t) { audioModalOpen = false; render(); }
      return;
    }
    if (action === 'close-skins-bg') {
      if (e.target === t) { skinModalOpen = false; render(); }
      return;
    }
    if (action === 'close-poster-bg') {
      if (e.target === t) { posterDataUrl = ''; render(); }
      return;
    }
    if (action === 'open-skins') {
      sfxTap();
      parentModalOpen = false;
      audioModalOpen = false;
      skinModalOpen = true;
      render();
      return;
    }
    if (action === 'close-skins') {
      sfxTap();
      skinModalOpen = false;
      render();
      return;
    }
    if (action === 'reset-skin') {
      sfxTap();
      const slot = t.dataset.slot as SkinSlot;
      if (slot) resetSkin(slot);
      showToast('已恢复默认矢量皮肤');
      render();
      return;
    }
    if (action === 'reset-all-skins') {
      sfxTap();
      resetAllSkins();
      showToast('已清空全部自定义皮肤');
      render();
      return;
    }
    if (action === 'open-poster') {
      sfxTap();
      const source = t.dataset.posterSource === 'arcade' ? 'arcade' : 'quiz';
      const st = engine.getState();
      const thId = (st.progress.battleTheme || 'delta') as any;
      let report: BattleReportData | null = null;
      if (source === 'arcade' && arcade.state.result) {
        const ar = arcade.state.result;
        report = {
          source: 'arcade',
          themeId: thId,
          title: '2D / 3D 战术街机战绩',
          subtitle: ar.unitLabel,
          tier: ar.tier,
          tierLabel: ar.tierLabel,
          accuracy: ar.accuracy,
          correct: ar.correct,
          total: ar.total,
          maxCombo: ar.maxCombo,
          starsEarned: ar.starsEarned,
          coinsEarned: ar.coinsEarned,
          score: ar.score,
          unitLabel: ar.unitLabel,
        };
      } else if (st.run && st.run.summary) {
        const s = st.run.summary;
        const rank = engine.getRankForAccuracy ? engine.getRankForAccuracy(s.accuracy) : { tier: 'S', label: '稳稳拿捏' };
        const uMeta = st.run.unitId ? unitById(st.run.unitId) : null;
        report = {
          source: 'quiz',
          themeId: thId,
          title: uMeta ? `${uMeta.code} ${uMeta.title}` : '一年级同步闯关',
          subtitle: '三角洲行动 · 战报档案',
          tier: rank.tier,
          tierLabel: rank.label,
          accuracy: s.accuracy,
          correct: st.run.correct,
          total: st.run.total,
          maxCombo: s.maxStreak,
          starsEarned: s.starsEarned,
          coinsEarned: s.coinsEarned || 0,
          unitLabel: uMeta ? `${uMeta.code} ${uMeta.title}` : '一年级全科同步',
        };
      }
      if (report) {
        posterTitle = '三角洲行动 · 战报档案';
        posterDataUrl = generateBattleReportPoster(report);
        render();
      }
      return;
    }
    if (action === 'close-poster') {
      sfxTap();
      posterDataUrl = '';
      render();
      return;
    }
    if (action === 'close-inspect-bg') {
      if (e.target === t) { inspectCardId = null; render(); }
      return;
    }
    if (action === 'inspect-operator') {
      sfxCardFlip();
      inspectOperatorRole = t.dataset.role || 'hero';
      render();
      return;
    }
    if (action === 'close-operator') {
      sfxTap();
      inspectOperatorRole = null;
      render();
      return;
    }
    if (action === 'close-operator-bg') {
      if (e.target === t) { inspectOperatorRole = null; render(); }
      return;
    }

    // 三角洲求生剧情战役动作
    if (action === 'open-operator-picker') {
      sfxTap();
      const cNow = engine.getState().progress.campaign;
      draftOperator = (cNow && cNow.selectedOperator) || 'hero';
      operatorPickerOpen = true;
      render();
      return;
    }
    if (action === 'close-operator-picker') {
      sfxTap();
      operatorPickerOpen = false;
      render();
      return;
    }
    if (action === 'close-operator-picker-bg') {
      if (e.target === t) { operatorPickerOpen = false; render(); }
      return;
    }
    if (action === 'pick-operator-draft') {
      sfxTap();
      const nextOp = t.dataset.op as OperatorId;
      if (nextOp === 'hero' || nextOp === 'runner' || nextOp === 'npc') {
        draftOperator = nextOp;
        render();
      }
      return;
    }
    if (action === 'confirm-operator-setup') {
      sfxLaserCharge();
      const stNow = engine.getState();
      const nextOp = (t.dataset.op || draftOperator) as OperatorId;
      if (stNow.progress.campaign) {
        // normalizeCampaign 会把未选过的新档补成 'none'，必须在覆盖前判断是否首次编队
        const needsStarter = !stNow.progress.campaign.starterChoice;
        const updated = applyOperatorSelection(stNow.progress.campaign, nextOp, true);
        engine.setCampaign(updated);
        persist();
        if (needsStarter) starterPickerOpen = true;
      }
      operatorPickerOpen = false;
      const opMeta = getOperatorPerk(nextOp);
      showToast(`编队确认：${opMeta.name}（${opMeta.perkTag}）已就位`);
      render();
      return;
    }
    if (action === 'pick-starter-pack') {
      const kind = t.dataset.kind as StarterPackKind;
      if (kind !== 'ration' && kind !== 'water' && kind !== 'medkit') return;
      const stNow = engine.getState();
      if (!stNow.progress.campaign) return;
      const next = applyStarterPack(stNow.progress.campaign, kind);
      engine.setCampaign(next);
      starterPickerOpen = false;
      persist();
      const starterNames = { ration: '战术干粮 ×2', water: '净化水壶 ×2', medkit: '急救医药箱 ×1' };
      sfxCorrect(2);
      showToast(`出发补给已入库：${starterNames[kind]}`);
      render();
      return;
    }
    if (action === 'use-supply') {
      const kind = t.dataset.supply as SupplyKind;
      const stNow = engine.getState();
      if (!stNow.progress.campaign) return;
      const res = useSupply(stNow.progress.campaign, kind);
      if (!res.ok) {
        sfxShieldBlock();
        showToast(`${res.label} · ${res.effect}`);
        return;
      }
      engine.setCampaign(res.campaign);
      if (kind === 'flare') {
        sfxLaserCharge();
        launchConfetti(28, ['#F59E0B', '#FDE68A', '#10B981']);
        triggerArenaOverlay('flare');
        spawnDanmaku('空投救援信号已发射！', 'ultimate');
        const qNow = stNow.run && stNow.run.currentQuestion;
        if (qNow && !qNow.interactive && !stNow.run.lastFeedback && Array.isArray(qNow.options)) {
          const elimIdx = pickEliminationIndex(qNow.options, qNow.answer, eliminatedIndices);
          if (elimIdx >= 0) eliminatedIndices = [...eliminatedIndices, elimIdx];
          flareHint = qNow.hint || `留意关键线索，排除 1 个错误选项后更稳！`;
        }
      } else {
        sfxCorrect(kind === 'medkit' ? 3 : 1);
        triggerArenaOverlay('heal');
      }
      persist();
      showToast(`${res.label}（${res.effect}）`);
      return;
    }
    if (action === 'start-chapter-exam') {
      const chId = (t.dataset.chapter || 'ch1') as ChapterId;
      const ch = getChapterDef(chId);
      if (!ch) return;
      sfxSpeedWhoosh();
      pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      eliminatedIndices = []; flareHint = '';
      const mission = buildActiveMissionForExam(chId);
      const s = engine.startRun({ mode: ch.subject, semester: ch.semester, mission });
      persist(); render(); window.scrollTo(0, 0);
      if (s.run && s.run.missionPerkNote) showToast(s.run.missionPerkNote);
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { bossHp: 100, callout: `${ch.code} 考核开始!` });
      return;
    }
    if (action === 'start-chapter-boss') {
      const chId = (t.dataset.chapter || 'ch1') as ChapterId;
      const ch = getChapterDef(chId);
      if (!ch) return;
      sfxLaserCharge();
      pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      eliminatedIndices = []; flareHint = '';
      const mission = buildActiveMissionForBoss(chId);
      const s = engine.startRun({ mode: mission.subject, semester: ch.semester, mission });
      persist(); render(); window.scrollTo(0, 0);
      if (s.run && s.run.missionPerkNote) showToast(s.run.missionPerkNote);
      const fx = ensureBattleFX();
      if (fx) fx.trigger('clash', { bossHp: 100, callout: `${ch.bossName} 降临!` });
      spawnDanmaku(`警报！${ch.bossName} 进入射程！`, 'ultimate');
      return;
    }
    if (action === 'start-side-mission') {
      const sideId = (t.dataset.side || 'side_food_water') as SideMissionId;
      sfxSpeedWhoosh();
      pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      eliminatedIndices = []; flareHint = '';
      const mission = buildActiveMissionForSide(sideId);
      const s = engine.startRun({ mode: mission.subject, semester: '1A', mission });
      persist(); render(); window.scrollTo(0, 0);
      if (s.run && s.run.missionPerkNote) showToast(s.run.missionPerkNote);
      return;
    }
    if (action === 'mission-revive') {
      sfxCorrect(2);
      const cNow = engine.getState().progress.campaign;
      if (cNow) {
        engine.setCampaign(reviveFromZero(cNow));
        triggerArenaOverlay('heal');
        persist();
        showToast('战地应急复苏完成：HP 恢复至 40');
      }
      return;
    }
    if (action === 'mission-jump-medical') {
      sfxSpeedWhoosh();
      clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
      eliminatedIndices = []; flareHint = '';
      const mission = buildActiveMissionForSide('side_medical');
      engine.startRun({ mode: mission.subject, semester: '1A', mission });
      persist(); render();
      return;
    }
    if (action === 'campaign-retry-mission') {
      const mType = t.dataset.mtype;
      const mId = t.dataset.mid || '';
      sfxSpeedWhoosh();
      eliminatedIndices = []; flareHint = '';
      if (mType === 'chapter_boss' && (mId === 'ch1' || mId === 'ch2' || mId === 'ch3')) {
        const ch = getChapterDef(mId)!;
        const mission = buildActiveMissionForBoss(mId);
        engine.startRun({ mode: mission.subject, semester: ch.semester, mission });
      } else if (mType === 'chapter_exam' && (mId === 'ch1' || mId === 'ch2' || mId === 'ch3')) {
        const ch = getChapterDef(mId)!;
        const mission = buildActiveMissionForExam(mId);
        engine.startRun({ mode: ch.subject, semester: ch.semester, mission });
      } else {
        const mission = buildActiveMissionForSide((mId || 'side_food_water') as SideMissionId);
        engine.startRun({ mode: mission.subject, semester: '1A', mission });
      }
      persist(); render();
      return;
    }
    if (action === 'close-drill-bg') {
      if (e.target === t) { clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); drillModal = null; render(); }
      return;
    }

    // 四级课程导航
    if (action === 'nav-brand') {
      sfxTap(); clearToast(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
      if (arcade.state.open) arcade.closeAll();
      overlayPage = null; lessonView = null; drillModal = null;
      const st = engine.getState();
      if (st.phase === 'paused' && st.run) { pendingResumeSnapshot = engine.serialize(); writeSave(pendingResumeSnapshot); }
      engine.goHome(); navStep = 'grade';
      if (!pendingResumeSnapshot) persist();
render(); return;
    }
    if (action === 'nav-to') { sfxTap(); clearToast(); lessonView = null; navStep = t.dataset.step || 'grade'; render(); return; }
    if (action === 'pick-grade') { sfxTap(); clearToast(); engine.setGrade(Number(t.dataset.grade)); navStep = 'semester'; persist(); render(); return; }
    if (action === 'locked-grade') { sfxTap(); showToast(`「${t.dataset.label}」新教材正在火热制作中，先来一年级闯关攒盲盒吧！`); return; }
    if (action === 'jump-last') { sfxTap(); clearToast(); navStep = 'units'; render(); return; }
    if (action === 'pick-sem') { sfxTap(); clearToast(); engine.setSemester(t.dataset.sem); navStep = 'subject'; persist(); render(); return; }
    if (action === 'pick-subj') { sfxTap(); clearToast(); engine.setSubject(t.dataset.subj); navStep = 'units'; persist(); render(); return; }
    if (action === 'switch-sem') { sfxTap(); clearToast(); engine.setSemester(t.dataset.sem); persist(); render(); return; }
    if (action === 'switch-subj') { sfxTap(); clearToast(); engine.setSubject(t.dataset.subj); persist(); render(); return; }
    if (action === 'set-length') { sfxTap(); engine.setPracticeLength(Number(t.dataset.len)); persist(); render(); return; }
    if (action === 'set-theme') {
      const nextTheme = t.dataset.theme;
      if (!nextTheme) return;
      engine.setBattleTheme(nextTheme);
      const th = themeById(nextTheme);
      sfxLaserCharge();
      const fx = ensureBattleFX();
      if (fx && th) {
        fx.setTheme(nextTheme, { heroName: th.heroName, bossName: th.bossName });
        fx.trigger('attack', { callout: th.short + ' 已切换!' });
      }
      if (th && th.hype && th.hype[0]) spawnDanmaku(th.hype[0], 'combo');
      persist(); render(); return;
    }

    // NPC 交互
    if (action === 'npc-shuffle') {
      if (!NPC_MOD) return;
      sfxTap(); npcShuffleSeed += 1; npcAnimateNext = true;
      if (drillModal && drillModal.briefingOpen) {
        npcCurrentLine = NPC_MOD.pickLine('briefing', drillModal.type, npcShuffleSeed);
render(); return;
      }
      if (arcade.state.open) {
        const gameMeta = arcade.state.gameId;
        npcCurrentLine = NPC_MOD.pickLine('briefing', gameMeta, npcShuffleSeed);
render(); return;
      }
      const stNow = engine.getState();
      const payload = resolveNpcPayload(stNow);
      npcLastContextKey = payload.contextKey;
      npcCurrentLine = NPC_MOD.pickLine(payload.category, payload.subKey, npcShuffleSeed);
      if (activeTracer && !drillModal) {
        const npcEl = appBody.querySelector('.npc-bar');
        if (npcEl) {
          npcEl.outerHTML = NPC_MOD.renderNpcBarHtml({
            themeId: 'delta',
            expr: npcCurrentLine.expr,
            badge: npcCurrentLine.badge,
            text: npcCurrentLine.text,
            collapsed: npcCollapsed,
            variant: 'compact',
            animate: true,
            uid: `shuf_${npcShuffleSeed}`,
          });
          npcAnimateNext = false;
          return;
        }
      }
render(); return;
    }
    if (action === 'npc-speak') {
      const pNow = engine.getState().progress;
      const aNow = pNow.audioSettings || {};
      if (!pNow.speechOn || aNow.speechOn === false) {
        showToast('已关闭语音朗读，可在「配音设置」中开启哦～');
        return;
      }
      if (drillModal && drillModal.briefingOpen && NPC_MOD) {
        const brief = NPC_MOD.getMiniGameBriefing(drillModal.type);
        if (brief && brief.speakText) speak(stripNpcDecor(brief.speakText), 'zh-CN', true);
        return;
      }
      if (npcCurrentLine && npcCurrentLine.text) speak(stripNpcDecor(npcCurrentLine.text), 'zh-CN', true);
      return;
    }
    if (action === 'npc-collapse') {
      sfxTap(); npcCollapsed = !npcCollapsed;
      if (activeTracer && !drillModal) {
        const stNow = engine.getState();
        const npcEl = appBody.querySelector('.npc-bar');
        if (npcEl && npcCurrentLine) {
          npcEl.outerHTML = NPC_MOD.renderNpcBarHtml({
            themeId: 'delta',
            expr: npcCurrentLine.expr,
            badge: npcCurrentLine.badge,
            text: npcCurrentLine.text,
            collapsed: npcCollapsed,
            variant: 'compact',
            animate: false,
            uid: `col_${npcCollapsed ? '1' : '0'}`,
          });
          return;
        }
      }
render(); return;
    }

    // 专项操练弹窗
    if (action === 'open-drill') {
      sfxTap(); clearTimers(); cleanupSpeechRec();
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      mathAnimStep = 0; traceHasInk = false; traceShowGuide = true;
      speakState = { status: 'idle', transcript: '' };
      npcAnimateNext = true;
      drillModal = { type: t.dataset.drill, idx: 0, briefingOpen: true };
render(); return;
    }
    if (action === 'drill-start' || action === 'drill-skip') {
      if (arcade.state.open && arcade.state.phase === 'briefing') {
        sfxSpeedWhoosh();
        arcade.startPlay();
        return;
      }
      if (!drillModal) return;
      sfxSpeedWhoosh();
      drillModal.briefingOpen = false;
render(); return;
    }
    if (action === 'drill-briefing') {
      if (!drillModal) return;
      sfxTap(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
      npcAnimateNext = true;
      drillModal.briefingOpen = true;
render(); return;
    }
    if (action === 'close-drill') { sfxTap(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); drillModal = null; render(); return; }
    if (action === 'drill-prev' || action === 'drill-next') {
      sfxTap(); clearTimers(); cleanupSpeechRec();
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      mathAnimStep = 0; traceHasInk = false; speakState = { status: 'idle', transcript: '' };
      drillModal.idx += action === 'drill-next' ? 1 : -1;
render(); return;
    }
    if (action === 'drill-jump') {
      sfxTap(); clearTimers(); mathAnimStep = 0;
      drillModal.idx = Number(t.dataset.idx) || 0;
      startMathAnimAutoPlay(); return;
    }

    // 三阶教学剧场
    if (action === 'open-unit-lesson') {
      sfxLaserCharge(); pendingResumeSnapshot = null; overlayPage = null; drillModal = null;
      blendState = { tappedInit: false, tappedFinal: false, collided: false };
      lessonAnimStep = 0;
      lessonView = { unitId: t.dataset.unit, step: 'principle', methodIdx: 0 };
      const lesson = engine.getLessonFor(t.dataset.unit);
      if (lesson) speak(lesson.principle.speak, 'zh-CN');
render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { bossHp: 100, callout: '能量充能中!' });
      return;
    }
    if (action === 'lesson-close') { sfxTap(); clearTimers(); lessonView = null; render(); return; }
    if (action === 'lesson-speak') {
      const lesson = lessonView && engine.getLessonFor(lessonView.unitId);
      if (lesson) speak(lessonView.step === 'principle' ? lesson.principle.speak : lesson.method.speak, 'zh-CN', true);
      return;
    }
    if (action === 'lesson-to-method') {
      sfxTap(); clearTimers();
      lessonView.step = 'method'; lessonView.methodIdx = 0;
      const lesson = engine.getLessonFor(lessonView.unitId);
      if (lesson) speak(lesson.method.speak, 'zh-CN');
render(); return;
    }
    if (action === 'lesson-back-principle') { sfxTap(); clearTimers(); lessonView.step = 'principle'; render(); return; }
    if (action === 'lesson-method-step') { sfxTap(); lessonView.methodIdx = Number(t.dataset.idx) || 0; render(); return; }
    if (action === 'lesson-skip' || action === 'lesson-start-practice') {
      sfxSpeedWhoosh(); clearTimers();
      const uid = lessonView.unitId;
      lessonView = null;
      const st = engine.getState();
      engine.startRun({ unitId: uid, length: st.progress.practiceLength || 12 });
      persist(); render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { bossHp: 100, callout: '全军出击!' });
      return;
    }

    // 直接开局
    if (action === 'start-mode') {
      sfxSpeedWhoosh(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, semester: st.progress.semester, length: st.progress.practiceLength || 12 });
      persist(); render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { bossHp: 100, callout: '全军出击!' });
      return;
    }
    if (action === 'replay') {
      sfxSpeedWhoosh(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      const st = engine.getState();
      engine.startRun({ mode: t.dataset.mode, unitId: t.dataset.unit || null, semester: st.progress.semester, length: st.progress.practiceLength || 12 });
      persist(); render();
      const fx = ensureBattleFX();
      if (fx) fx.trigger('charge', { bossHp: 100, callout: '再次出击!' });
      return;
    }
    if (action === 'resume-saved' && pendingResumeSnapshot) {
      engine.restore(pendingResumeSnapshot); engine.resume(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null;
      sfxTap(); persist(); render(); return;
    }
    if (action === 'discard-saved') { pendingResumeSnapshot = null; sfxTap(); persist(); render(); return; }

    // 拼读互动
    if (action === 'blend-tap') {
      sfxTap();
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      let blend = q && q.blend;
      if (drillModal && drillModal.type === 'cn_blend') {
        const list = modalViews.getDrillItems('cn_blend');
        blend = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (lessonView) {
        blend = { initial: 'b', toneFinal: 'ā', syllable: 'bā', word: '八个' };
      }
      if (t.dataset.part === 'initial') { blendState.tappedInit = true; if (blend) speak(blend.initial, 'zh-CN', true); }
      else if (t.dataset.part === 'medial') { if (blend && blend.medial) speak(blend.medial, 'zh-CN', true); }
      else { blendState.tappedFinal = true; if (blend) speak(blend.toneFinal, 'zh-CN', true); }
render(); return;
    }
    if (action === 'blend-collide') {
      sfxSpeedWhoosh(); blendState.collided = true;
      let blend: any = null;
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (drillModal && drillModal.type === 'cn_blend') {
        const list = modalViews.getDrillItems('cn_blend');
        blend = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (lessonView) {
        blend = { syllable: 'bā', char: '八', word: '八个' };
      } else if (q && q.blend) blend = q.blend;
      if (blend) speak(`${blend.syllable}，${blend.word || blend.char || ''}`, 'zh-CN', true);
      launchConfetti(16, ['#38bdf8', '#fde047', '#ffffff']);
render(); return;
    }

    // 书写画板控制
    if (action === 'trace-undo') { sfxTap(); if (activeTracer) activeTracer.undo(); return; }
    if (action === 'trace-clear') { sfxTap(); if (activeTracer) activeTracer.clear(); return; }
    if (action === 'trace-toggle-guide') {
      sfxTap();
      if (activeTracer) { traceShowGuide = activeTracer.toggleGuide(); t.textContent = traceShowGuide ? '👁 隐藏范字' : '👁 显示范字'; }
      return;
    }
    if (action === 'trace-done') {
      if (!traceHasInk) return;
      const res = engine.submitAnswer('__PASS__');
      if (res.ok) { fireAnswerFeedback(res.feedback); persist(); render(); }
      return;
    }

    // 英语口语跟读
    if (action === 'speak-model') {
      let item: any = null;
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (drillModal && drillModal.type === 'en_speak') {
        const list = modalViews.getDrillItems('en_speak');
        item = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (q && q.speakItem) item = q.speakItem;
      if (item) speak(item.target, 'en-US', true, t.dataset.slow === '1');
      return;
    }
    if (action === 'speak-record') {
      let item: any = null;
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (drillModal && drillModal.type === 'en_speak') {
        const list = modalViews.getDrillItems('en_speak');
        item = list[((drillModal.idx % list.length) + list.length) % list.length];
      } else if (q && q.speakItem) item = q.speakItem;
      if (item) triggerSpeakRecord(item.target);
      return;
    }
    if (action === 'speak-self-pass') { speakState = { status: 'success', transcript: '' }; completeSpeakPass(); return; }

    // 数学动画
    if (action === 'toggle-math-anim') {
      sfxLaserCharge(); mathAnimOpen = !mathAnimOpen;
      if (mathAnimOpen) startMathAnimAutoPlay();
      else { clearTimers(); render(); }
      return;
    }
    if (action === 'anim-step') {
      sfxTap(); clearTimers();
      const s = Number(t.dataset.step) || 0;
      if (lessonView) lessonAnimStep = s;
      else mathAnimStep = s;
render(); return;
    }
    if (action === 'anim-next-step') {
      sfxTap(); clearTimers();
      if (lessonView) lessonAnimStep = (lessonAnimStep + 1) % 3;
      else mathAnimStep = (mathAnimStep + 1) % 3;
render(); return;
    }
    if (action === 'anim-play') {
      sfxLaserCharge();
      if (lessonView) { lessonAnimStep = (lessonAnimStep + 1) % 3; render(); }
      else startMathAnimAutoPlay();
      return;
    }

    // 凑十蒸笼
    if (action === 'move-one') {
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (q && q.visual && q.visual.type === 'make10' && make10Moved < q.visual.need) {
        make10Moved += 1; sfxTap();
        if (make10Moved === q.visual.need) sfxCorrect(2);
render();
      }
      return;
    }
    if (action === 'answer') {
      if (t.dataset.optSpeak) speak(t.dataset.optSpeak, 'zh-CN', true);
      const res = engine.submitAnswer(t.dataset.value);
      if (res.ok) { fireAnswerFeedback(res.feedback); persist(); render(); }
      return;
    }
    if (action === 'next') {
      sfxTap(); clearTimers(); cleanupSpeechRec();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') {
        const passed = !s.run?.summary?.missionResolution || s.run.summary.missionResolution.passed;
        if (passed) {
          sfxFanfare(); launchConfetti(60);
          const fx = ensureBattleFX();
          if (fx) fx.trigger('victory', { bossHp: 0 });
          spawnDanmaku(s.run?.mission ? '任务完成！战利品已空投！' : '全场MVP！快领空投盲盒！', 'ultimate');
        } else {
          sfxWrong();
          spawnDanmaku('未通过考核，调整状态再战！', 'shield');
        }
      }
      persist(); render(); return;
    }
    if (action === 'speak') {
      if (drillModal) {
        const list = modalViews.getDrillItems(drillModal.type);
        const it = list[((drillModal.idx % list.length) + list.length) % list.length];
        if (drillModal.type === 'cn_trace') speak(`${it.char}，${it.pinyin}，共 ${it.strokes} 画`, 'zh-CN', true);
        else if (drillModal.type === 'en_trace') speak(it.target, 'en-US', true);
        return;
      }
      const q = engine.getState().run && engine.getState().run.currentQuestion;
      if (q) speak(q.speakText, q.speakLang, true);
      return;
    }
    if (action === 'pause') { engine.pause(); persist(); render(); return; }
    if (action === 'resume') { engine.resume(); persist(); render(); return; }
    if (action === 'go-home') {
      clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
      if (arcade.state.open) arcade.closeAll();
      const st = engine.getState();
      if (st.phase === 'paused' && st.run) { pendingResumeSnapshot = engine.serialize(); writeSave(pendingResumeSnapshot); }
      engine.goHome(); overlayPage = null; lessonView = null; inspectOperatorRole = null; navStep = 'grade';
      if (!pendingResumeSnapshot) persist();
render(); return;
    }
    if (action === 'go-units') { sfxTap(); clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); engine.goHome(); overlayPage = null; lessonView = null; navStep = 'units'; persist(); render(); return; }

    // 盲盒卡册
    if (action === 'open-gacha') { sfxTap(); clearToast(); if (arcade.state.open) arcade.closeAll(); overlayPage = 'gacha'; render(); return; }
    if (action === 'open-album') { sfxTap(); clearToast(); if (arcade.state.open) arcade.closeAll(); overlayPage = 'album'; render(); return; }
    if (action === 'close-overlay') { sfxTap(); clearToast(); overlayPage = null; render(); return; }
    if (action === 'filter-album') { sfxTap(); albumFilter = t.dataset.filter || 'all'; render(); return; }
    if (action === 'inspect-card') { sfxCardFlip(); inspectCardId = t.dataset.card || null; render(); return; }
    if (action === 'close-inspect') { sfxTap(); inspectCardId = null; render(); return; }
    if (action === 'draw-pack') {
      const count = Number(t.dataset.count) === 5 ? 5 : 1;
      const res = engine.drawPack(t.dataset.series, count);
      if (!res.ok) { showToast(`闯关币还差 ${res.needed || 0} 枚，再闯一关就能抽啦！`); return; }
      sfxPackRiser();
      packSession = { seriesId: t.dataset.series, stage: 'sealed', result: res, flipped: res.results.map(() => false) };
      persist(); render(); return;
    }
    if (action === 'rip-pack' && packSession && packSession.stage === 'sealed') {
      packSession.stage = 'ripping'; sfxFoilRip(); render();
      window.setTimeout(() => { if (!packSession) return; packSession.stage = 'reveal'; render(); }, 420);
      return;
    }
    if (action === 'flip-card' && packSession && packSession.stage === 'reveal') {
      const idx = Number(t.dataset.idx);
      if (packSession.flipped[idx]) { inspectCardId = packSession.result.results[idx].card.id; render(); return; }
      packSession.flipped[idx] = true;
      const r = packSession.result.results[idx];
      sfxCardFlip(); sfxReveal(r.rarity);
      if (r.refund > 0) window.setTimeout(sfxDuplicate, 220);
      if (r.rarity === 'UR') launchConfetti(70, ['#ff6b9d', '#ffd166', '#06d6a0', '#4cc9f0', '#c084fc']);
      else if (r.rarity === 'SSR') launchConfetti(48, ['#fde047', '#f59e0b', '#fff', '#fb923c']);
      else if (r.rarity === 'SR') launchConfetti(28, ['#a855f7', '#d8b4fe', '#fff', '#60a5fa']);
render(); return;
    }
    if (action === 'flip-all' && packSession && packSession.stage === 'reveal') {
      let bestRank = 0;
      const rank: Record<string, number> = { R: 1, SR: 2, SSR: 3, UR: 4 };
      packSession.result.results.forEach((r: any, i: number) => {
        packSession.flipped[i] = true;
        if (rank[r.rarity] > bestRank) bestRank = rank[r.rarity];
      });
      const bestR = Object.keys(rank).find((k) => rank[k] === bestRank) || 'R';
      sfxCardFlip(); sfxReveal(bestR);
      if (packSession.result.totalRefund > 0) window.setTimeout(sfxDuplicate, 260);
      if (bestR === 'UR') launchConfetti(72, ['#ff6b9d', '#ffd166', '#06d6a0', '#4cc9f0', '#c084fc']);
      else if (bestR === 'SSR') launchConfetti(50, ['#fde047', '#f59e0b', '#fff']);
      else if (bestR === 'SR') launchConfetti(30, ['#a855f7', '#d8b4fe', '#fff']);
render(); return;
    }
    if (action === 'close-pack') { sfxTap(); packSession = null; render(); return; }
    if (action === 'close-pack-to-album') { sfxTap(); packSession = null; overlayPage = 'album'; render(); return; }

    // 音频 & 家长面板
    if (action === 'open-audio') { sfxTap(); refreshVoices(); parentModalOpen = false; audioModalOpen = true; render(); return; }
    if (action === 'close-audio') { sfxTap(); audioModalOpen = false; render(); return; }
    if (action === 'test-zh-voice') { speak('大脑CPU直接拉满！这波操作666，准备拿下对面！', 'zh-CN', true); return; }
    if (action === 'test-en-voice') { speak('Hello! Super star! Awesome strike!', 'en-US', true); return; }
    if (action === 'set-speed') { sfxTap(); engine.updateAudioSettings({ speed: t.dataset.speed }); persist(); render(); return; }
    if (action === 'toggle-sound') {
      const on = engine.toggleSound();
      syncBgm();
      if (on) { audio.unlock(); sfxTap(); }
      persist(); render(); return;
    }
    if (action === 'toggle-speech') { const on = engine.toggleSpeech(); if (!on) audio.cancelSpeech(); persist(); render(); return; }
    if (action === 'toggle-sound-quick') {
      const on = engine.toggleSound();
      syncBgm();
      if (on) { audio.unlock(); sfxTap(); }
      persist(); render(); return;
    }
    if (action === 'toggle-speech-quick') {
      const on = engine.toggleSpeech();
      if (on) { audio.unlock(); speak('中文提示已开启。', 'zh-CN'); }
      else audio.cancelSpeech();
      persist(); render(); return;
    }
    if (action === 'toggle-praise') { engine.updateAudioSettings({ praiseVoiceOn: !(engine.getState().progress.audioSettings.praiseVoiceOn !== false) }); persist(); render(); return; }
    if (action === 'toggle-npc') { engine.updateAudioSettings({ npcEnabled: !(engine.getState().progress.audioSettings.npcEnabled !== false) }); persist(); render(); return; }
    if (action === 'toggle-bgm') { engine.updateAudioSettings({ bgmOn: !engine.getState().progress.audioSettings.bgmOn }); syncBgm(); persist(); render(); return; }
    if (action === 'toggle-reduce-motion') { engine.updateAudioSettings({ reduceMotion: !engine.getState().progress.audioSettings.reduceMotion }); persist(); render(); return; }
    if (action === 'toggle-reduce-flash') { engine.updateAudioSettings({ reduceFlash: !engine.getState().progress.audioSettings.reduceFlash }); persist(); render(); return; }
    if (action === 'set-shake') { sfxTap(); engine.updateAudioSettings({ shakeStrength: Number(t.dataset.shake) }); persist(); render(); return; }
    if (action === 'open-parent') { parentModalOpen = true; render(); return; }
    if (action === 'close-parent') { parentModalOpen = false; render(); return; }
    if (action === 'reset-all') {
      if (window.confirm('确定要清空所有星星、闯关币、卡册和单元记录吗？')) {
        pendingResumeSnapshot = null; packSession = null; inspectCardId = null; inspectOperatorRole = null; overlayPage = null; lessonView = null; drillModal = null; navStep = 'grade';
        clearTimers(); cleanupSpeechRec(); destroyActiveTracer();
        if (arcade.state.open) arcade.closeAll();
        engine.resetProgress(); syncBgm(); parentModalOpen = false;
        draftOperator = 'hero'; operatorPickerOpen = true; eliminatedIndices = []; flareHint = '';
        persist(); render();
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    const state = engine.getState();
    if (drillModal) {
      if (e.key === 'Escape') { clearTimers(); cleanupSpeechRec(); destroyActiveTracer(); drillModal = null; render(); }
      return;
    }
    if (inspectCardId) {
      if (e.key === 'Escape') { inspectCardId = null; render(); }
      return;
    }
    if (inspectOperatorRole) {
      if (e.key === 'Escape') { inspectOperatorRole = null; render(); }
      return;
    }
    if (skinModalOpen) {
      if (e.key === 'Escape') { skinModalOpen = false; render(); }
      return;
    }
    if (operatorPickerOpen) {
      if (e.key === 'Escape') { operatorPickerOpen = false; render(); }
      return;
    }
    if (posterDataUrl) {
      if (e.key === 'Escape') { posterDataUrl = ''; render(); }
      return;
    }
    if (audioModalOpen) {
      if (e.key === 'Escape') { audioModalOpen = false; render(); }
      return;
    }
    if (parentModalOpen) {
      if (e.key === 'Escape') { parentModalOpen = false; render(); }
      return;
    }
      if (arcade.state.open) {
        if (e.key === 'Escape') {
          if (arcade.state.burstMode) arcade.finishBurstNow();
          else arcade.exitGame(true);
          return;
        }
        if (arcade.state.phase === 'playing') {
          if (e.key === '1') arcade.setLane(0);
          else if (e.key === '2') arcade.setLane(1);
          else if (e.key === '3') arcade.setLane(2);
        }
        return;
      }
    if (state.phase === 'paused' && !overlayPage && !lessonView) {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.resume(); persist(); render(); }
      return;
    }
    if (overlayPage || lessonView || state.phase !== 'playing' || !state.run) return;
    if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { engine.pause(); persist(); render(); return; }
    if (e.key.toLowerCase() === 'r' && state.run.currentQuestion) {
      speak(state.run.currentQuestion.speakText, state.run.currentQuestion.speakLang, true);
      return;
    }
    if (state.run.awaitingNext && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); clearTimers(); cleanupSpeechRec();
      const s = engine.nextQuestion();
      if (s.phase === 'settled') {
        const passed = !s.run?.summary?.missionResolution || s.run.summary.missionResolution.passed;
        if (passed) {
          sfxFanfare(); launchConfetti(60);
          const fx = ensureBattleFX();
          if (fx) fx.trigger('victory', { bossHp: 0 });
          spawnDanmaku(s.run?.mission ? '任务完成！战利品已空投！' : '全场MVP！快领空投盲盒！', 'ultimate');
        } else {
          sfxWrong();
          spawnDanmaku('未通过考核，调整状态再战！', 'shield');
        }
      }
      persist(); render(); return;
    }
    const idx = ['1', '2', '3', '4'].indexOf(e.key);
    const q = state.run.currentQuestion;
    if (idx >= 0 && !state.run.awaitingNext && q && !q.interactive) {
      const opt = q.options[idx];
      if (opt) {
        const res = engine.submitAnswer(opt.value);
        if (res.ok) { fireAnswerFeedback(res.feedback); persist(); render(); }
      }
    }
  });

  (window as any).__GA__ = {
    id: 'yangcheng-grade1-game',
    version: '7.0.0',
    title: '三角洲行动 · 羊城特训营',
    getState: () => engine.getState(),
    getNav: () => ({ navStep, overlayPage, lessonView, drillModal, audioModalOpen, parentModalOpen, arcade: arcade.state }),
    getNpcState: () => ({ collapsed: npcCollapsed, shuffleSeed: npcShuffleSeed, currentLine: npcCurrentLine, enabled: isNpcEnabled() }),
    toggleNpc: (on: boolean) => { engine.updateAudioSettings({ npcEnabled: Boolean(on) }); persist(); render(); return isNpcEnabled(); },
    setNav: (step: string) => { if (arcade.state.open) arcade.closeAll(); overlayPage = null; lessonView = null; drillModal = null; navStep = step; render(); },
    setBattleTheme: (themeId: string) => { engine.setBattleTheme(themeId); const th = themeById(themeId); const fx = ensureBattleFX(); if (fx && th) fx.setTheme(themeId, { heroName: th.heroName, bossName: th.bossName }); persist(); render(); return themeId; },
    setSeed: (s: number) => engine.reseed(s),
    openLesson: (unitId: string) => { if (arcade.state.open) arcade.closeAll(); overlayPage = null; drillModal = null; lessonView = { unitId, step: 'principle', methodIdx: 0 }; render(); },
    openDrill: (type: string, skipBriefing?: boolean) => { if (arcade.state.open) arcade.closeAll(); overlayPage = null; lessonView = null; npcAnimateNext = true; drillModal = { type, idx: 0, briefingOpen: !skipBriefing }; render(); },
    openArcade: (subj?: string) => { overlayPage = null; lessonView = null; drillModal = null; arcade.openHub({ subject: (subj as any) || 'mix' }); },
    launchArcade: (gameId: string, skipBriefing?: boolean) => {
      overlayPage = null; lessonView = null; drillModal = null;
      arcade.selectGame(gameId as any);
      if (skipBriefing) return arcade.startPlay();
      return undefined;
    },
    triggerBattle: (mode: string, payload: any) => { const fx = ensureBattleFX(); if (fx) fx.trigger(mode, payload); return fx ? fx.getState() : null; },
    startRun: (arg1: any, arg2?: any) => { if (arcade.state.open) arcade.closeAll(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null; drillModal = null; const st = engine.startRun(arg1, arg2); persist(); render(); return st; },
    submitAnswer: (v: any) => { const r = engine.submitAnswer(v); if (r.ok) fireAnswerFeedback(r.feedback); persist(); render(); return r; },
    nextQuestion: () => { const st = engine.nextQuestion(); persist(); render(); return st; },
    drawPack: (seriesId: string, count: number) => { const r = engine.drawPack(seriesId, count); persist(); render(); return r; },
    openGacha: () => { if (arcade.state.open) arcade.closeAll(); overlayPage = 'gacha'; render(); },
    openAlbum: () => { if (arcade.state.open) arcade.closeAll(); overlayPage = 'album'; render(); },
    openAudio: () => { audioModalOpen = true; render(); },
    openSkins: () => { skinModalOpen = true; render(); },
    getSkins: () => getAllSkins(),
    openPoster: (report?: BattleReportData) => {
      const thId = (engine.getState().progress.battleTheme || 'delta') as any;
      const fallbackReport: BattleReportData = report || {
        source: 'quiz',
        themeId: thId,
        title: '一年级同步闯关',
        subtitle: '三角洲行动 · 战报档案',
        tier: 'SSS',
        tierLabel: '教科书级封神！',
        accuracy: 100,
        correct: 12,
        total: 12,
        maxCombo: 12,
        starsEarned: 3,
        coinsEarned: 155,
        unitLabel: '一年级同步特训',
      };
      posterTitle = fallbackReport.subtitle;
      posterDataUrl = generateBattleReportPoster(fallbackReport);
      render();
      return posterDataUrl;
    },
    pause: () => { const st = engine.pause(); persist(); render(); return st; },
    resume: () => { const st = engine.resume(); persist(); render(); return st; },
    goHome: () => { if (arcade.state.open) arcade.closeAll(); overlayPage = null; lessonView = null; drillModal = null; navStep = 'grade'; const st = engine.goHome(); persist(); render(); return st; },
    resetProgress: () => { if (arcade.state.open) arcade.closeAll(); pendingResumeSnapshot = null; overlayPage = null; lessonView = null; drillModal = null; navStep = 'grade'; const st = engine.resetProgress(); persist(); render(); return st; },
  };

render();
}
