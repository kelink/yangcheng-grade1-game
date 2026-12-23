import { buildArcadeDeck } from '../games/adapter.ts';
import { ARCADE_GAMES, getArcadeGameMeta, launchArcadeGame } from '../games/registry.ts';
import type {
  ArcadeController,
  ArcadeGameId,
  ArcadeHudSnapshot,
  ArcadeQuestion,
  ArcadeResult,
} from '../games/types.ts';
import { mapQuestionToHintKey, pickLine, renderBriefingCardHtml, renderNpcBarHtml } from '../npc/npc.ts';
import { recordArcadeResult } from '../storage/storage.ts';
import { arcadeFeedbackSpeech, arcadeQuestionSpeech, arcadeResultSpeech } from '../games/speech.ts';
import type { AudioController } from '../audio/audio.ts';
import type { BattleTheme, NpcExpression, SaveDataV7, Subject } from '../types/index.ts';
import { esc } from './dom.ts';
import { icon, type IconName } from './icons.ts';

export type ArcadePhase = 'hub' | 'briefing' | 'intro' | 'countdown' | 'loading' | 'playing' | 'result';

export interface ArcadeViewState {
  open: boolean;
  phase: ArcadePhase;
  burstMode: boolean;
  durationSec: number;
  gameId: ArcadeGameId;
  subject: Subject | 'mix';
  unitId: string | null;
  unitLabel: string;
  hud: ArcadeHudSnapshot | null;
  npcExpr: NpcExpression;
  npcLine: string;
  npcBadge: string;
  result: ArcadeResult | null;
  errorMsg: string;
  shuffleIdx: number;
  introPending: boolean;
  introStage: 'guide' | 'question';
  countdown: number;
}

export interface ArcadeManagerDeps {
  getProgress: () => SaveDataV7;
  commitProgress?: (next: SaveDataV7) => void;
  persist: () => void;
  audio: AudioController;
  onRender: () => void;
  onConfetti: (count?: number, colors?: string[]) => void;
  onToast: (msg: string) => void;
}

export interface ArcadeManager {
  state: ArcadeViewState;
  openHub: (opts?: { subject?: Subject | 'mix'; unitId?: string | null; unitLabel?: string }) => void;
  selectGame: (gameId: ArcadeGameId, opts?: { subject?: Subject | 'mix'; unitId?: string | null; unitLabel?: string }) => void;
  setSubject: (subject: Subject | 'mix') => void;
  startPlay: () => Promise<void>;
  startBurst: (gameId: ArcadeGameId, opts?: { durationSec?: number; onFinish?: (coins: number, hits: number) => void }) => void;
  finishBurstNow: () => void;
  skipIntro: () => void;
  reopenBriefing: () => void;
  exitGame: (toHub?: boolean) => void;
  closeAll: () => void;
  setLane: (lane: 0 | 1 | 2) => void;
  moveLane: (delta: -1 | 1) => void;
  triggerSpecial: () => void;
  speakCurrent: () => void;
  render: (themeId: BattleTheme) => string;
  mountStageIfNeeded: (rootEl: HTMLElement) => void;
}

export function createArcadeManager(deps: ArcadeManagerDeps): ArcadeManager {
  let controller: ArcadeController | null = null;
  let mountedForSession = false;
  let pendingStart = false;
  let startGeneration = 0;
  let countdownTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingDeck: { questions: ArcadeQuestion[]; unitLabel: string } | null = null;
  let burstOnFinish: ((coins: number, hits: number) => void) | null = null;

  const state: ArcadeViewState = {
    open: false,
    phase: 'hub',
    burstMode: false,
    durationSec: 10,
    gameId: 'eggy_runner',
    subject: 'mix',
    unitId: null,
    unitLabel: '全科巅峰混合',
    hud: null,
    npcExpr: 'idle',
    npcLine: '三角洲行动大厅已就绪，选定出击模式！',
    npcBadge: '行动大厅',
    result: null,
    errorMsg: '',
    shuffleIdx: 0,
    introPending: false,
    introStage: 'guide',
    countdown: 0,
  };

  function invalidateIntro(clearDeck = false) {
    startGeneration += 1;
    if (countdownTimer !== null) {
      clearTimeout(countdownTimer);
      countdownTimer = null;
    }
    if (state.introPending || state.phase === 'intro') deps.audio.cancelSpeech();
    state.introPending = false;
    state.countdown = 0;
    pendingStart = false;
    if (clearDeck) pendingDeck = null;
  }

  function beginCountdown(generation: number) {
    if (generation !== startGeneration || !state.open) return;
    state.introPending = false;
    state.phase = 'countdown';
    state.countdown = 3;
    deps.audio.sfxTap();
    deps.onRender();

    const step = () => {
      countdownTimer = setTimeout(() => {
        countdownTimer = null;
        if (generation !== startGeneration || !state.open || state.phase !== 'countdown') return;
        state.countdown -= 1;
        if (state.countdown > 0) {
          deps.audio.sfxTap();
          deps.onRender();
          step();
          return;
        }
        state.phase = 'loading';
        pendingStart = true;
        deps.audio.sfxLaserCharge();
        deps.onRender();
      }, 1000);
    };
    step();
  }

  function destroyController() {
    if (controller) {
      try {
        controller.destroy();
      } catch {
        // ignore cleanup error
      }
      controller = null;
    }
    mountedForSession = false;
  }

  function openHub(opts?: { subject?: Subject | 'mix'; unitId?: string | null; unitLabel?: string }) {
    invalidateIntro(true);
    destroyController();
    burstOnFinish = null;
    state.burstMode = false;
    state.open = true;
    state.phase = 'hub';
    state.errorMsg = '';
    if (opts?.subject) state.subject = opts.subject;
    state.unitId = opts?.unitId ?? null;
    state.unitLabel = opts?.unitLabel || (state.subject === 'mix' ? '全科巅峰混合' : '一年级精选');
    state.npcExpr = 'hype';
    state.npcLine = '欢迎进入三角洲行动大厅，全部对接广州一年级真题库！';
    state.npcBadge = '行动大厅';
    deps.audio.sfxTap();
    deps.onRender();
  }

  function startBurst(
    gameId: ArcadeGameId,
    opts?: { durationSec?: number; onFinish?: (coins: number, hits: number) => void }
  ) {
    invalidateIntro(true);
    destroyController();
    deps.audio.unlock();
    deps.audio.cancelSpeech();
    burstOnFinish = opts?.onFinish || null;
    state.open = true;
    state.burstMode = true;
    state.durationSec = Math.max(3, opts?.durationSec ?? 10);
    state.gameId = gameId;
    state.phase = 'loading';
    state.result = null;
    state.errorMsg = '';
    state.hud = {
      mode: 'burst',
      timeLeftSec: state.durationSec,
      durationSec: state.durationSec,
      hits: 0,
      index: 0,
      total: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      correct: 0,
      wrong: 0,
      shield: 3,
      maxShield: 3,
      question: null,
      statusText: '准备突击！',
      statusTone: 'hype',
    };
    state.npcExpr = 'hype';
    state.npcBadge = '10秒自由爽玩';
    state.npcLine = gameId === 'plant_blaster'
      ? '直接点射铁隼靶机与黄金补给舱，赚取金币！'
      : '切道收集能量核心与补给箱，躲避红色路障赚金币！';
    pendingStart = true;
    deps.audio.sfxLaserCharge();
    deps.onRender();
  }

  function finishBurstNow() {
    if (!state.burstMode) return;
    if (controller?.finishNow) {
      controller.finishNow();
      return;
    }
    const hits = state.hud?.hits || 0;
    const coins = Math.min(12, Math.max(2, hits * 2));
    const cb = burstOnFinish;
    burstOnFinish = null;
    invalidateIntro(true);
    destroyController();
    const nextProgress = deps.getProgress();
    nextProgress.coins = (nextProgress.coins || 0) + coins;
    deps.commitProgress?.(nextProgress);
    deps.persist();
    state.open = false;
    state.burstMode = false;
    state.phase = 'hub';
    deps.onToast(`突击收获 +${coins} 金币！`);
    if (cb) cb(coins, hits);
    else deps.onRender();
  }

  function selectGame(
    gameId: ArcadeGameId,
    opts?: { subject?: Subject | 'mix'; unitId?: string | null; unitLabel?: string }
  ) {
    invalidateIntro(true);
    destroyController();
    burstOnFinish = null;
    state.burstMode = false;
    state.open = true;
    state.gameId = gameId;
    if (opts?.subject) state.subject = opts.subject;
    if (opts && 'unitId' in opts) state.unitId = opts.unitId ?? null;
    if (opts?.unitLabel) state.unitLabel = opts.unitLabel;
    state.phase = 'briefing';
    state.result = null;
    state.errorMsg = '';
    state.shuffleIdx += 1;
    deps.audio.sfxTap();
    deps.onRender();
  }

  function setSubject(subject: Subject | 'mix') {
    state.subject = subject;
    state.unitId = null;
    state.unitLabel =
      subject === 'cn'
        ? '语文一年级精选'
        : subject === 'math'
          ? '数学一年级精选'
          : subject === 'en'
            ? '英语一年级精选'
            : '全科巅峰混合';
    deps.audio.sfxTap();
    deps.onRender();
  }

  async function startPlay() {
    invalidateIntro(true);
    const generation = startGeneration;
    destroyController();
    deps.audio.unlock();
    deps.audio.cancelSpeech();
    const meta = getArcadeGameMeta(state.gameId);
    const p = deps.getProgress();
    pendingDeck = buildArcadeDeck({
      subject: state.subject,
      semester: p.semester,
      unitId: state.unitId,
      count: meta.roundLength,
      seed: (Date.now() & 0xffffff) || 42,
    });
    state.unitLabel = pendingDeck.unitLabel;
    const firstQuestion = pendingDeck.questions[0] || null;
    const intro = state.gameId === 'plant_blaster'
      ? '欢迎来到防空雷达拦截。先听题，再点携带正确答案的铁隼靶机。答对加分，答错不扣分，护盾会帮你挡一下。'
      : state.gameId === 'eggy_runner'
        ? '欢迎来到疾速突防行动。先听题，再切到写着答案的车道。答对加分，答错不扣分，护盾会帮你挡一下。'
        : '欢迎来到星门空投撤离。先听题，再切到写着答案的星门。答对加分，答错不扣分，护盾会帮你挡一下。';
    state.phase = 'intro';
    state.errorMsg = '';
    state.hud = null;
    state.result = null;
    state.introPending = true;
    state.introStage = 'guide';
    state.countdown = 0;
    const initHint = pickLine('hint', state.subject === 'cn' ? 'cn_general' : state.subject === 'en' ? 'en_general' : 'math_general', state.shuffleIdx);
    state.npcExpr = initHint.expr;
    state.npcBadge = '突击任务';
    state.npcLine = initHint.text;
    deps.onRender();
    await deps.audio.speakAndWait(intro, 'zh-CN');
    if (generation !== startGeneration || !state.open || state.phase !== 'intro') return;
    if (firstQuestion) {
      state.introStage = 'question';
      deps.onRender();
      await deps.audio.speakAndWait(arcadeQuestionSpeech(firstQuestion, false), 'zh-CN');
      if (generation !== startGeneration || !state.open || state.phase !== 'intro') return;
    }
    beginCountdown(generation);
  }

  function skipIntro() {
    if (state.phase !== 'intro') return;
    invalidateIntro(false);
    beginCountdown(startGeneration);
  }

  function patchLiveHudDom() {
    if (typeof document === 'undefined' || !state.hud) return;
    const h = state.hud;
    if (state.burstMode) {
      const left = Math.max(0, h.timeLeftSec ?? state.durationSec);
      const pct = Math.max(0, Math.min(100, (left / Math.max(1, state.durationSec)) * 100));
      const timerNum = document.getElementById('burst-timer-num');
      const timerFill = document.getElementById('burst-timer-fill');
      const hitsEl = document.getElementById('burst-hits');
      const coinsEl = document.getElementById('burst-coins-preview');
      const statusEl = document.getElementById('arcade-status-toast');
      if (timerNum) timerNum.textContent = `${Math.ceil(left)}s`;
      if (timerFill) timerFill.style.width = `${pct.toFixed(1)}%`;
      if (hitsEl) hitsEl.textContent = `命中 ${h.hits ?? 0}`;
      if (coinsEl) coinsEl.textContent = `预计 +${Math.min(12, Math.max(2, (h.hits ?? 0) * 2))} 币`;
      if (statusEl) {
        statusEl.textContent = h.statusText;
        statusEl.className = `arcade-status-toast tone-${h.statusTone}`;
      }
      const spBtn = document.getElementById('arcade-special-btn') as HTMLButtonElement | null;
      const spFill = document.getElementById('arcade-special-fill');
      const spText = document.getElementById('arcade-special-text');
      if (spBtn && typeof h.specialCharge === 'number') {
        const pct = Math.max(0, Math.min(100, Math.round(h.specialCharge)));
        const ready = Boolean(h.specialReady || pct >= 100);
        spBtn.classList.toggle('is-ready', ready);
        spBtn.disabled = !ready;
        if (spFill) spFill.style.width = `${pct}%`;
        if (spText) spText.textContent = ready ? (h.specialLabel || 'EMP 冲刺 · 就绪!') : `EMP 充能 ${pct}%`;
      }
      return;
    }
    const progressEl = document.getElementById('arcade-hud-progress');
    const scoreEl = document.getElementById('arcade-hud-score');
    const comboEl = document.getElementById('arcade-hud-combo');
    const speedEl = document.getElementById('arcade-hud-speed');
    const qTextEl = document.getElementById('arcade-q-text');
    const qTagEl = document.getElementById('arcade-q-tag');
    const statusEl = document.getElementById('arcade-status-toast');
    const ctrl0 = document.getElementById('arcade-ctrl-0');
    const ctrl1 = document.getElementById('arcade-ctrl-1');
    const ctrl2 = document.getElementById('arcade-ctrl-2');

    if (progressEl) progressEl.textContent = `波次 ${h.index}/${h.total}`;
    if (scoreEl) scoreEl.textContent = `${h.score} 分`;
    if (comboEl) comboEl.textContent = h.combo > 0 ? `COMBO ${h.combo}x` : `护盾 ${h.shield}`;
    if (speedEl && h.speedLabel) speedEl.textContent = h.speedLabel;

    if (h.question) {
      const subjLabel =
        h.question.subject === 'cn' ? '语文' : h.question.subject === 'math' ? '数学' : '英语';
      if (qTagEl) qTagEl.textContent = `${subjLabel} · ${h.question.unitLabel}`;
      if (qTextEl) qTextEl.textContent = h.question.prompt;
      if (ctrl0) ctrl0.textContent = `01 · ${h.question.choices[0]}`;
      if (ctrl1) ctrl1.textContent = `02 · ${h.question.choices[1]}`;
      if (ctrl2) ctrl2.textContent = `03 · ${h.question.choices[2]}`;
      const bad = h.statusTone === 'bad';
      const ci = h.question.correctIndex;
      ctrl0?.classList.toggle('is-correct', bad && ci === 0);
      ctrl0?.classList.toggle('is-wrong', bad && h.pickedIndex === 0);
      ctrl1?.classList.toggle('is-correct', bad && ci === 1);
      ctrl1?.classList.toggle('is-wrong', bad && h.pickedIndex === 1);
      ctrl2?.classList.toggle('is-correct', bad && ci === 2);
      ctrl2?.classList.toggle('is-wrong', bad && h.pickedIndex === 2);
    }

    if (statusEl) {
      statusEl.textContent = h.statusText;
      statusEl.className = `arcade-status-toast tone-${h.statusTone}`;
    }
  }

  function patchLiveNpcDom() {
    if (typeof document === 'undefined') return;
    const slot = document.getElementById('arcade-npc-live');
    if (!slot) return;
    const themeId = deps.getProgress().battleTheme || 'delta';
    slot.innerHTML = renderNpcBarHtml({
      themeId,
      expr: state.npcExpr,
      badge: state.npcBadge,
      text: state.npcLine,
      variant: 'compact',
      uid: 'arcade_live',
    });
  }

  async function mountStageIfNeeded(_rootEl: HTMLElement) {
    if (!state.open || (state.phase !== 'loading' && state.phase !== 'playing')) return;
    if (mountedForSession || !pendingStart) return;

    const stage = document.getElementById('arcade-canvas-frame');
    if (!stage) return;

    mountedForSession = true;
    pendingStart = false;

    const meta = getArcadeGameMeta(state.gameId);
    const p = deps.getProgress();
    const deck = state.burstMode
      ? { questions: [], unitLabel: '奖励突击' }
      : (pendingDeck || buildArcadeDeck({
          subject: state.subject,
          semester: p.semester,
          unitId: state.unitId,
          count: meta.roundLength,
          seed: (Date.now() & 0xffffff) || 42,
        }));
    pendingDeck = null;
    const { questions, unitLabel } = deck;
    state.unitLabel = unitLabel;

    try {
      const ctrl = await launchArcadeGame(state.gameId, {
        mode: state.burstMode ? 'burst' : 'quiz',
        durationSec: state.burstMode ? state.durationSec : undefined,
        container: stage,
        questions,
        themeId: 'delta',
        subject: state.subject,
        unitId: state.unitId,
        unitLabel,
        accessibility: {
          reduceMotion: Boolean(p.audioSettings?.reduceMotion),
          shakeStrength:
            typeof p.audioSettings?.shakeStrength === 'number'
              ? p.audioSettings.shakeStrength
              : 1,
          reduceFlash: Boolean(p.audioSettings?.reduceFlash),
        },
        callbacks: {
          onHudUpdate(snap) {
            const previous = state.hud;
            const prevIndex = previous?.index;
            state.hud = snap;
            if (!state.burstMode) {
              if (snap.statusTone === 'good' || snap.statusTone === 'bad') {
                const feedback = arcadeFeedbackSpeech(snap, previous?.score || 0);
                if (feedback) deps.audio.speakQueued(feedback, 'zh-CN');
              }
              if (snap.question && snap.index !== prevIndex && snap.statusTone === 'neutral') {
                // Wave 1 was already read during the pre-game intro screen before the 3-2-1 countdown.
                if (prevIndex !== undefined) {
                  deps.audio.speakQueued(arcadeQuestionSpeech(snap.question, false), 'zh-CN');
                }
                const h = pickLine('hint', mapQuestionToHintKey({ subject: snap.question.subject }), snap.index + state.shuffleIdx);
                state.npcExpr = h.expr;
                state.npcBadge = `波次 ${snap.index} 任务`;
                state.npcLine = h.text;
                patchLiveNpcDom();
              }
            }
            patchLiveHudDom();
          },
          onNpcReact(expr, line, badge) {
            state.npcExpr = expr;
            state.npcLine = line;
            if (badge) state.npcBadge = badge;
            patchLiveNpcDom();
          },
          onSfx(event, combo) {
            deps.audio.sfxArcade(event, combo);
          },
          onSpeak(text, lang) {
            deps.audio.speak(text, lang);
          },
          onComplete(result) {
            destroyController();
            if (state.burstMode || result.mode === 'burst') {
              const coins = result.coinsEarned;
              const hits = result.hits ?? result.correct;
              const nextProgress = deps.getProgress();
              nextProgress.coins = (nextProgress.coins || 0) + coins;
              deps.commitProgress?.(nextProgress);
              deps.persist();
              const cb = burstOnFinish;
              burstOnFinish = null;
              state.open = false;
              state.burstMode = false;
              state.phase = 'hub';
              deps.onConfetti(42, ['#10B981', '#F59E0B', '#FDE68A', '#F1F5F9']);
              deps.onToast(`突击收获 +${coins} 金币！`);
              if (cb) cb(coins, hits);
              else deps.onRender();
              return;
            }
            deps.audio.speakQueued(arcadeResultSpeech(result), 'zh-CN');
            const nextProgress = deps.getProgress();
            recordArcadeResult(nextProgress, result);
            deps.commitProgress?.(nextProgress);
            deps.persist();
            state.result = result;
            state.phase = 'result';
            if (result.accuracy >= 80) {
              deps.onConfetti(80, ['#F59E0B', '#FDE68A', '#10B981', '#F1F5F9']);
            } else {
              deps.onConfetti(36, ['#F59E0B', '#10B981', '#94A3B8']);
            }
            deps.onRender();
          },
          onError(err) {
            state.errorMsg = err.message || '引擎启动失败';
            state.phase = 'hub';
            deps.onToast(`引擎异常：${state.errorMsg}`);
            deps.onRender();
          },
        },
      });
      const phaseNow = state.phase as ArcadePhase;
      if (!state.open || phaseNow === 'hub' || phaseNow === 'result') {
        ctrl.destroy();
        return;
      }
      controller = ctrl;
      state.phase = 'playing';
      const loader = document.getElementById('arcade-loading-overlay');
      if (loader) loader.remove();
      patchLiveHudDom();
      patchLiveNpcDom();
    } catch (err) {
      mountedForSession = false;
      state.errorMsg = err instanceof Error ? err.message : '游戏资源加载失败';
      state.phase = 'hub';
      deps.onToast(`加载失败：${state.errorMsg}`);
      deps.onRender();
    }
  }

  function reopenBriefing() {
    invalidateIntro(true);
    destroyController();
    state.phase = 'briefing';
    state.shuffleIdx += 1;
    deps.audio.sfxTap();
    deps.onRender();
  }

  function exitGame(toHub = true) {
    invalidateIntro(true);
    destroyController();
    if (toHub) {
      state.phase = 'hub';
      deps.audio.sfxTap();
      deps.onRender();
    } else {
      state.open = false;
      deps.audio.sfxTap();
      deps.onRender();
    }
  }

  function closeAll() {
    invalidateIntro(true);
    destroyController();
    state.open = false;
    state.phase = 'hub';
    deps.audio.sfxTap();
    deps.onRender();
  }

  function speakCurrent() {
    const q = state.hud?.question;
    if (!q) return;
    deps.audio.speak(arcadeQuestionSpeech(q, false), 'zh-CN');
  }

  function renderHub(themeId: BattleTheme): string {
    const p = deps.getProgress();
    const subjects: Array<{ id: Subject | 'mix'; label: string }> = [
      { id: 'mix', label: '全科混合' },
      { id: 'cn', label: '语文' },
      { id: 'math', label: '数学' },
      { id: 'en', label: '英语' },
    ];

    const pillsHtml = subjects
      .map(
        (s) =>
          `<button class="arcade-subj-pill ${state.subject === s.id ? 'active' : ''}" data-action="arcade-subj" data-subj="${s.id}">${s.label}</button>`
      )
      .join('');

    const cardsHtml = ARCADE_GAMES.map((g) => {
      const st = p.arcadeStats?.[g.id];
      const recordLine = st
        ? `最佳 ${st.bestScore} 分 · ${st.bestTier} 级 · 已玩 ${st.runs} 局`
        : '尚无战绩 · 首战记录同步至档案';
      return `
        <article class="arcade-card" style="--card-accent:${g.accent};--card-accent2:${g.accent2};">
          <div class="arcade-card-top">
            <div class="arcade-card-icon">${icon((g.icon as IconName) || 'gamepad', 24)}</div>
            <div class="arcade-card-info">
              <h3 class="arcade-card-title">${esc(g.title)}</h3>
              <p class="arcade-card-sub">${esc(g.subtitle)}</p>
            </div>
            <span class="arcade-engine-badge">${esc(g.badge)}</span>
          </div>
          <div class="arcade-card-meta tabular">
            <span>操控：${esc(g.controlsHint)}</span>
            <span>${esc(recordLine)}</span>
          </div>
          <div class="arcade-card-actions">
            <button class="arcade-play-btn" data-action="arcade-pick" data-game="${g.id}">
              进入简报与出击（${esc(g.dimension)}） ${icon('chevronRight', 15)}
            </button>
          </div>
        </article>`;
    }).join('');

    return `
      <section class="arcade-hub">
        <div class="arcade-hub-head">
          <div>
            <h2>2D / 3D 战术街机大厅</h2>
            <div class="arcade-hub-sub">
              当前题库：<b>${esc(state.unitLabel)}</b> · 按需懒加载 Phaser 3 / Three.js
            </div>
          </div>
          <div class="arcade-head-actions">
            <button class="btn-secondary btn-sm" data-action="open-skins">${icon('layers', 14)} 皮肤挂载</button>
            <button class="btn-ghost btn-sm" data-action="arcade-close">${icon('chevronLeft', 14)} 返回终端</button>
          </div>
        </div>
        ${renderNpcBarHtml({
          themeId,
          expr: state.npcExpr,
          badge: state.npcBadge,
          text: state.npcLine,
          variant: 'compact',
          uid: 'arcade_hub',
        })}
        <div>
          <div class="arcade-filter-lbl">题库范围</div>
          <div class="arcade-subject-bar">${pillsHtml}</div>
        </div>
        <div class="arcade-grid">${cardsHtml}</div>
      </section>`;
  }

  function renderBriefing(themeId: BattleTheme): string {
    const meta = getArcadeGameMeta(state.gameId);
    const briefHtml = renderBriefingCardHtml(state.gameId, {
      themeId,
      shuffleIdx: state.shuffleIdx,
      ctaLabel: `接任务出击（${meta.dimension} ${meta.engine}）`,
    });
    return `
      <section class="arcade-hub">
        <div class="arcade-hub-head">
          <button class="btn-ghost btn-sm" data-action="arcade-back-hub">${icon('chevronLeft', 14)} 切换街机模式</button>
          <span class="arcade-engine-badge" style="border-color:${meta.accent};">${esc(meta.badge)} · ${esc(state.unitLabel)}</span>
        </div>
        <div class="arcade-brief-wrap">
          ${briefHtml}
        </div>
      </section>`;
  }

  function renderIntro(): string {
    const meta = getArcadeGameMeta(state.gameId);
    const firstQ = pendingDeck?.questions[0] || null;
    const speechOn = Boolean(deps.getProgress().speechOn && deps.getProgress().audioSettings?.speechOn !== false);
    const statusLabel = state.introStage === 'question' ? '正在读第 1 题…' : '正在介绍玩法…';
    const previewChoices = firstQ
      ? firstQ.choices
          .map(
            (c, i) =>
              `<div class="arcade-pregame-choice"><span class="arcade-pregame-idx">0${i + 1}</span><span class="arcade-pregame-choice-txt">${esc(c)}</span></div>`
          )
          .join('')
      : '';

    return `
      <section class="arcade-pregame arcade-pregame-intro" aria-live="polite" data-arcade-pregame="intro">
        <div class="arcade-pregame-top">
          <span class="arcade-pregame-badge">${esc(meta.shortTitle)} · 第 1/${meta.roundLength} 题</span>
          <button type="button" class="arcade-exit-btn" data-action="arcade-exit">撤出</button>
        </div>
        <div class="arcade-pregame-status">
          <span class="arcade-pulse-dot" aria-hidden="true"></span>
          <span>${esc(statusLabel)}</span>
        </div>
        <div class="arcade-pregame-card">
          ${firstQ ? `<div class="arcade-pregame-prompt">${esc(firstQ.prompt)}</div>` : `<div class="arcade-pregame-prompt">${esc(meta.title)}</div>`}
          ${previewChoices ? `<div class="arcade-pregame-choices" aria-label="本轮第 1 题选项预览">${previewChoices}</div>` : ''}
        </div>
        <div class="arcade-pregame-actions">
          <button type="button" class="arcade-pregame-mute" data-action="toggle-speech-quick" aria-pressed="${speechOn}">
            ${icon(speechOn ? 'mic' : 'micOff', 18)}
            <span>${speechOn ? '静音' : '开语音'}</span>
          </button>
          <button type="button" class="arcade-skip-intro" data-action="arcade-skip-intro">跳过语音</button>
        </div>
      </section>`;
  }

  function renderCountdown(): string {
    const meta = getArcadeGameMeta(state.gameId);
    const firstQ = pendingDeck?.questions[0] || null;
    const n = Math.max(1, Math.min(3, state.countdown || 3));
    const bars = [3, 2, 1]
      .map((step) => `<span class="arcade-cd-bar ${step >= n ? 'is-active' : ''}"></span>`)
      .join('');

    return `
      <section class="arcade-pregame arcade-pregame-countdown" aria-live="assertive" data-arcade-pregame="countdown" data-count="${n}">
        <div class="arcade-pregame-top">
          <span class="arcade-pregame-badge">${esc(meta.shortTitle)} · 即将开始</span>
          <button type="button" class="arcade-exit-btn" data-action="arcade-exit">撤出</button>
        </div>
        ${firstQ ? `<div class="arcade-cd-prompt">${esc(firstQ.prompt)}</div>` : ''}
        <div class="arcade-cd-stage">
          <div class="arcade-cd-label">准备开始</div>
          <div class="arcade-cd-num num-${n}" id="arcade-countdown-num" data-count="${n}">${n}</div>
          <div class="arcade-cd-bars" aria-hidden="true">${bars}</div>
        </div>
      </section>`;
  }

  function renderPlaying(themeId: BattleTheme): string {
    const meta = getArcadeGameMeta(state.gameId);
    const h = state.hud;
    if (state.burstMode) {
      const left = Math.max(0, h?.timeLeftSec ?? state.durationSec);
      const pct = Math.max(0, Math.min(100, (left / Math.max(1, state.durationSec)) * 100));
      const isBlaster = state.gameId === 'plant_blaster';
      const isRunner = state.gameId === 'eggy_runner';
      const hintLine = isBlaster
        ? '点靶或按 1/2/3 拦截铁隼与精英母舰'
        : isRunner
          ? '切道收集补给箱，满充能点 EMP 冲刺震碎路障'
          : '切道收集能量核心与补给箱，躲避红色路障';
      const btnLabels = isBlaster ? ['01 左靶', '02 中靶', '03 右靶'] : ['01 左道', '02 中道', '03 右道'];
      const spCharge = Math.max(0, Math.min(100, Math.round(h?.specialCharge ?? 0)));
      const spReady = Boolean(h?.specialReady || spCharge >= 100);
      const specialHtml = isRunner
        ? `<button type="button" class="arcade-special-btn ${spReady ? 'is-ready' : ''}" id="arcade-special-btn" data-action="arcade-special" ${spReady ? '' : 'disabled'} aria-label="EMP 冲刺技能">
            <span class="arcade-special-fill" id="arcade-special-fill" style="width:${spCharge}%"></span>
            <span class="arcade-special-label">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>
              <span id="arcade-special-text">${spReady ? 'EMP 冲刺 · 就绪!' : `EMP 充能 ${spCharge}%`}</span>
            </span>
          </button>`
        : '';
      return `
        <section class="arcade-stage-shell is-burst-mode" data-arcade-game="${meta.id}" data-burst="1">
          <div class="burst-hud-bar">
            <div class="burst-stats tabular">
              <span class="burst-timer-pill" id="burst-timer-num">${Math.ceil(left)}s</span>
              <span class="arcade-stat-chip score" id="burst-hits">命中 ${h?.hits ?? 0}</span>
              <span class="arcade-stat-chip combo" id="burst-coins-preview">+${Math.min(12, Math.max(2, (h?.hits ?? 0) * 2))} 币</span>
            </div>
            <button type="button" class="btn-secondary btn-sm burst-skip-btn" data-action="burst-skip">提前下一题</button>
          </div>
          <div class="burst-timer-track"><div class="burst-timer-fill" id="burst-timer-fill" style="width:${pct.toFixed(1)}%"></div></div>
          <div class="burst-hint-line">${esc(meta.title)} · ${esc(hintLine)}</div>
          <div class="arcade-canvas-frame" id="arcade-canvas-frame">
            <div class="arcade-status-toast tone-${h?.statusTone || 'hype'}" id="arcade-status-toast">${esc(h?.statusText || '准备突击！')}</div>
            ${state.phase === 'loading' ? `<div class="arcade-loading" id="arcade-loading-overlay" aria-live="polite"><div class="arcade-spinner"></div><div>正在切入 ${esc(meta.shortTitle)}…</div></div>` : ''}
          </div>
          ${specialHtml}
          <div class="arcade-controls-bar" role="group" aria-label="突击操控">
            <button type="button" class="arcade-ctrl-btn lane-0" id="arcade-ctrl-0" data-action="arcade-lane" data-lane="0">${btnLabels[0]}</button>
            <button type="button" class="arcade-ctrl-btn lane-1 lane-center" id="arcade-ctrl-1" data-action="arcade-lane" data-lane="1">${btnLabels[1]}</button>
            <button type="button" class="arcade-ctrl-btn lane-2" id="arcade-ctrl-2" data-action="arcade-lane" data-lane="2">${btnLabels[2]}</button>
          </div>
        </section>`;
    }
    const c0 = h?.question?.choices[0] ?? '左道';
    const c1 = h?.question?.choices[1] ?? '中道';
    const c2 = h?.question?.choices[2] ?? '右道';
    // 答错讲解期内重渲染也要保留红/绿答题卡状态
    const ctrlMark = (i: number) =>
      h && h.question && h.statusTone === 'bad'
        ? i === h.question.correctIndex
          ? ' is-correct'
          : i === h.pickedIndex
            ? ' is-wrong'
            : ''
        : '';

    return `
      <section class="arcade-stage-shell" data-arcade-game="${meta.id}">
        <div class="arcade-hud-bar">
          <div class="arcade-hud-stats tabular">
            <span class="arcade-stat-chip" id="arcade-hud-progress">波次 ${h?.index ?? 1}/${h?.total ?? meta.roundLength}</span>
            <span class="arcade-stat-chip score" id="arcade-hud-score">${h?.score ?? 0} 分</span>
            <span class="arcade-stat-chip combo" id="arcade-hud-combo">${h && h.combo > 0 ? `COMBO ${h.combo}x` : `护盾 ${h?.shield ?? 3}`}</span>
            <span class="arcade-stat-chip" id="arcade-hud-speed">${esc(h?.speedLabel || meta.badge)}</span>
          </div>
          <button class="arcade-exit-btn" data-action="arcade-exit">撤出</button>
        </div>

        <div class="arcade-question-banner">
          <div class="arcade-q-body">
            <div class="arcade-q-tag" id="arcade-q-tag">${esc(state.unitLabel)}</div>
            <div class="arcade-q-text" id="arcade-q-text">${esc(h?.question?.prompt || '正在准备题目…')}</div>
          </div>
          <button class="arcade-q-speak" data-action="arcade-speak" aria-label="重听题目和选项" title="重听题目和选项">${icon('volume', 17)}</button>
        </div>

        <div class="arcade-canvas-frame" id="arcade-canvas-frame">
          <div class="arcade-status-toast tone-${h?.statusTone || 'neutral'}" id="arcade-status-toast">
            ${esc(h?.statusText || '准备起飞')}
          </div>
          ${
            state.phase === 'loading'
              ? `<div class="arcade-loading" id="arcade-loading-overlay" aria-live="polite">
                  <div class="arcade-spinner"></div>
                  <div>正在启动 ${esc(meta.engine)} 引擎…</div>
                </div>`
              : ''
          }
        </div>

        <div class="arcade-controls-bar" role="group" aria-label="车道与开火控制">
          <button type="button" class="arcade-ctrl-btn lane-0${ctrlMark(0)}" id="arcade-ctrl-0" data-action="arcade-lane" data-lane="0">01 · ${esc(c0)}</button>
          <button type="button" class="arcade-ctrl-btn lane-1 lane-center${ctrlMark(1)}" id="arcade-ctrl-1" data-action="arcade-lane" data-lane="1">02 · ${esc(c1)}</button>
          <button type="button" class="arcade-ctrl-btn lane-2${ctrlMark(2)}" id="arcade-ctrl-2" data-action="arcade-lane" data-lane="2">03 · ${esc(c2)}</button>
        </div>

        <div id="arcade-npc-live">
          ${renderNpcBarHtml({
            themeId,
            expr: state.npcExpr,
            badge: state.npcBadge,
            text: state.npcLine,
            variant: 'compact',
            uid: 'arcade_live',
          })}
        </div>
      </section>`;
  }

  function renderResult(themeId: BattleTheme): string {
    const r = state.result;
    const meta = getArcadeGameMeta(state.gameId);
    if (!r) return renderHub(themeId);
    return `
      <section class="arcade-result-card">
        <div class="result-subtitle">${esc(meta.title)} · 战绩结算</div>
        <div class="arcade-tier-badge tabular" style="color:${r.tierColor};">${esc(r.tier)}</div>
        <div class="result-tier-label">${esc(r.tierLabel)}</div>
        ${renderNpcBarHtml({
          themeId,
          expr: r.accuracy >= 80 ? 'hype' : 'proud',
          badge: '结算播报',
          text: state.npcLine,
          variant: 'compact',
          uid: 'arcade_result',
        })}
        <div class="arcade-result-stats tabular">
          <div class="arcade-result-stat"><div class="k">总得分</div><div class="v">${r.score}</div></div>
          <div class="arcade-result-stat"><div class="k">命中率</div><div class="v">${r.correct}/${r.total} (${r.accuracy}%)</div></div>
          <div class="arcade-result-stat"><div class="k">最高连击</div><div class="v">${r.maxCombo}x</div></div>
          <div class="arcade-result-stat"><div class="k">补给收益</div><div class="v">+${r.coinsEarned} 币 / +${r.starsEarned} 星</div></div>
        </div>
        <div class="arcade-result-actions">
          <button class="arcade-play-btn" data-action="arcade-replay" style="--card-accent:${meta.accent};--card-accent2:${meta.accent2};">
            ${icon('refresh', 15)} 再飙一局
          </button>
          <button class="btn-secondary btn-sm" data-action="open-poster" data-poster-source="arcade">${icon('download', 14)} 生成战报档案 PNG</button>
          <button class="btn-secondary btn-sm" data-action="arcade-brief">复盘简报</button>
          <button class="btn-ghost btn-sm" data-action="arcade-back-hub">返回街机大厅</button>
        </div>
      </section>`;
  }

  return {
    state,
    openHub,
    selectGame,
    setSubject,
    startPlay,
    startBurst,
    finishBurstNow,
    skipIntro,
    reopenBriefing,
    exitGame,
    closeAll,
    setLane: (lane) => controller?.setLane?.(lane),
    moveLane: (delta) => controller?.moveLane?.(delta),
    triggerSpecial: () => controller?.triggerSpecial?.(),
    speakCurrent,
    mountStageIfNeeded,
    render(themeId) {
      if (state.phase === 'briefing') return renderBriefing(themeId);
      if (state.phase === 'intro') return renderIntro();
      if (state.phase === 'countdown') return renderCountdown();
      if (state.phase === 'loading' || state.phase === 'playing') return renderPlaying(themeId);
      if (state.phase === 'result') return renderResult(themeId);
      return renderHub(themeId);
    },
  };
}
