import { buildArcadeDeck } from '../games/adapter.ts';
import { ARCADE_GAMES, getArcadeGameMeta, launchArcadeGame } from '../games/registry.ts';
import type {
  ArcadeController,
  ArcadeGameId,
  ArcadeHudSnapshot,
  ArcadeResult,
} from '../games/types.ts';
import { renderBriefingCardHtml, renderNpcBarHtml } from '../npc/npc.ts';
import { recordArcadeResult } from '../storage/storage.ts';
import type { AudioController } from '../audio/audio.ts';
import type { BattleTheme, NpcExpression, SaveDataV7, Subject } from '../types/index.ts';
import { esc } from './dom.ts';

export type ArcadePhase = 'hub' | 'briefing' | 'loading' | 'playing' | 'result';

export interface ArcadeViewState {
  open: boolean;
  phase: ArcadePhase;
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
}

export interface ArcadeManagerDeps {
  getProgress: () => SaveDataV7;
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
  reopenBriefing: () => void;
  exitGame: (toHub?: boolean) => void;
  closeAll: () => void;
  setLane: (lane: 0 | 1 | 2) => void;
  moveLane: (delta: -1 | 1) => void;
  speakCurrent: () => void;
  render: (themeId: BattleTheme) => string;
  mountStageIfNeeded: (rootEl: HTMLElement) => void;
}

export function createArcadeManager(deps: ArcadeManagerDeps): ArcadeManager {
  let controller: ArcadeController | null = null;
  let mountedForSession = false;
  let pendingStart = false;

  const state: ArcadeViewState = {
    open: false,
    phase: 'hub',
    gameId: 'neon_rush_3d',
    subject: 'mix',
    unitId: null,
    unitLabel: '全科巅峰混合',
    hud: null,
    npcExpr: 'idle',
    npcLine: '三大街机大挑战已开机！选一款开飙吧～',
    npcBadge: '街机大厅',
    result: null,
    errorMsg: '',
    shuffleIdx: 0,
  };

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
    destroyController();
    state.open = true;
    state.phase = 'hub';
    state.errorMsg = '';
    if (opts?.subject) state.subject = opts.subject;
    state.unitId = opts?.unitId ?? null;
    state.unitLabel = opts?.unitLabel || (state.subject === 'mix' ? '全科巅峰混合' : '一年级精选');
    state.npcExpr = 'hype';
    state.npcLine = '欢迎来到 2D / 3D 街机大挑战！全部对接一年级真题，玩出 SSS！';
    state.npcBadge = '街机大厅';
    deps.audio.sfxTap();
    deps.onRender();
  }

  function selectGame(
    gameId: ArcadeGameId,
    opts?: { subject?: Subject | 'mix'; unitId?: string | null; unitLabel?: string }
  ) {
    destroyController();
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
    destroyController();
    deps.audio.unlock();
    deps.audio.sfxLaserCharge();
    state.phase = 'loading';
    state.errorMsg = '';
    state.hud = null;
    state.result = null;
    pendingStart = true;
    deps.onRender();
  }

  function patchLiveHudDom() {
    if (typeof document === 'undefined' || !state.hud) return;
    const h = state.hud;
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

    if (progressEl) progressEl.textContent = `关 ${h.index}/${h.total}`;
    if (scoreEl) scoreEl.textContent = `${h.score} 分`;
    if (comboEl) comboEl.textContent = h.combo > 0 ? `🔥 ${h.combo}连` : `🛡 ${h.shield}`;
    if (speedEl && h.speedLabel) speedEl.textContent = h.speedLabel;

    if (h.question) {
      const subjLabel =
        h.question.subject === 'cn' ? '语文' : h.question.subject === 'math' ? '数学' : '英语';
      if (qTagEl) qTagEl.textContent = `${subjLabel} · ${h.question.unitLabel}`;
      if (qTextEl) qTextEl.textContent = h.question.prompt;
      if (ctrl0) ctrl0.textContent = `1 · ${h.question.choices[0]}`;
      if (ctrl1) ctrl1.textContent = `2 · ${h.question.choices[1]}`;
      if (ctrl2) ctrl2.textContent = `3 · ${h.question.choices[2]}`;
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
    const themeId = deps.getProgress().battleTheme || 'titan';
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
    const { questions, unitLabel } = buildArcadeDeck({
      subject: state.subject,
      semester: p.semester,
      unitId: state.unitId,
      count: meta.roundLength,
      seed: (Date.now() & 0xffffff) || 42,
    });
    state.unitLabel = unitLabel;

    try {
      const ctrl = await launchArcadeGame(state.gameId, {
        container: stage,
        questions,
        themeId: p.battleTheme || meta.themeId,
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
            state.hud = snap;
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
            recordArcadeResult(deps.getProgress(), result);
            deps.persist();
            state.result = result;
            state.phase = 'result';
            if (result.accuracy >= 80) {
              deps.onConfetti(90, ['#38bdf8', '#fde047', '#f472b6', '#34d399']);
            } else {
              deps.onConfetti(40);
            }
            deps.onRender();
          },
          onError(err) {
            state.errorMsg = err.message || '引擎启动失败';
            state.phase = 'hub';
            deps.onToast(`⚠️ ${state.errorMsg}`);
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
    destroyController();
    state.phase = 'briefing';
    state.shuffleIdx += 1;
    deps.audio.sfxTap();
    deps.onRender();
  }

  function exitGame(toHub = true) {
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
    destroyController();
    state.open = false;
    state.phase = 'hub';
    deps.audio.sfxTap();
    deps.onRender();
  }

  function speakCurrent() {
    const q = state.hud?.question;
    if (!q) return;
    deps.audio.speak(q.speakText || q.prompt, q.speakLang || 'zh-CN', true);
  }

  function renderHub(themeId: BattleTheme): string {
    const p = deps.getProgress();
    const subjects: Array<{ id: Subject | 'mix'; label: string }> = [
      { id: 'mix', label: '🔥 全科混合' },
      { id: 'cn', label: '🥟 语文' },
      { id: 'math', label: '🚂 数学' },
      { id: 'en', label: '🎈 英语' },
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
        : '尚无战绩 · 首战拿双倍成就感！';
      return `
        <article class="arcade-card" style="--card-accent:${g.accent};--card-accent2:${g.accent2};">
          <div class="arcade-card-top">
            <div class="arcade-card-icon">${g.icon}</div>
            <div class="arcade-card-info">
              <h3 class="arcade-card-title">${esc(g.title)}</h3>
              <p class="arcade-card-sub">${esc(g.subtitle)}</p>
            </div>
            <span class="arcade-engine-badge">${esc(g.badge)}</span>
          </div>
          <div class="arcade-card-meta">
            <span>🎮 ${esc(g.controlsHint)}</span>
            <span>🏆 ${esc(recordLine)}</span>
          </div>
          <div class="arcade-card-actions">
            <button class="arcade-play-btn" data-action="arcade-pick" data-game="${g.id}">
              立即出战（${esc(g.dimension)}）➜
            </button>
          </div>
        </article>`;
    }).join('');

    return `
      <section class="arcade-hub">
        <div class="arcade-hub-head">
          <div>
            <h2>🕹️ 2D / 3D 街机大挑战</h2>
            <div style="font-size:12.5px;color:#93c5fd;margin-top:2px;">
              当前题库：<b>${esc(state.unitLabel)}</b> · 按需懒加载 Phaser 3 / Three.js
            </div>
          </div>
          <button class="btn-ghost btn-sm" data-action="arcade-close">← 返回主界面</button>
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
          <div style="font-size:12px;color:#cbd5e1;font-weight:800;margin-bottom:6px;">选择题库科目：</div>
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
      ctaLabel: `接任务开冲！（${meta.dimension} ${meta.engine}）`,
    });
    return `
      <section class="arcade-hub">
        <div class="arcade-hub-head">
          <button class="btn-ghost btn-sm" data-action="arcade-back-hub">← 换一款街机</button>
          <span class="arcade-engine-badge" style="border-color:${meta.accent};">${esc(meta.badge)} · ${esc(state.unitLabel)}</span>
        </div>
        <div class="arcade-brief-wrap">
          ${briefHtml}
        </div>
      </section>`;
  }

  function renderPlaying(themeId: BattleTheme): string {
    const meta = getArcadeGameMeta(state.gameId);
    const h = state.hud;
    const isBlaster = state.gameId === 'plant_blaster';
    const c0 = h?.question?.choices[0] ?? '左道';
    const c1 = h?.question?.choices[1] ?? '中道';
    const c2 = h?.question?.choices[2] ?? '右道';

    return `
      <section class="arcade-stage-shell" data-arcade-game="${meta.id}">
        <div class="arcade-hud-bar">
          <div class="arcade-hud-stats">
            <span class="arcade-stat-chip" id="arcade-hud-progress">关 ${h?.index ?? 1}/${h?.total ?? meta.roundLength}</span>
            <span class="arcade-stat-chip score" id="arcade-hud-score">${h?.score ?? 0} 分</span>
            <span class="arcade-stat-chip combo" id="arcade-hud-combo">${h && h.combo > 0 ? `🔥 ${h.combo}连` : `🛡 ${h?.shield ?? 3}`}</span>
            <span class="arcade-stat-chip" id="arcade-hud-speed">${esc(h?.speedLabel || meta.badge)}</span>
          </div>
          <button class="arcade-exit-btn" data-action="arcade-exit">退出</button>
        </div>

        <div class="arcade-question-banner">
          <div class="arcade-q-body">
            <div class="arcade-q-tag" id="arcade-q-tag">${esc(state.unitLabel)}</div>
            <div class="arcade-q-text" id="arcade-q-text">${esc(h?.question?.prompt || '正在准备题目…')}</div>
          </div>
          <button class="arcade-q-speak" data-action="arcade-speak" aria-label="朗读题目">🔊</button>
        </div>

        <div class="arcade-canvas-frame" id="arcade-canvas-frame">
          <div class="arcade-status-toast tone-${h?.statusTone || 'neutral'}" id="arcade-status-toast">
            ${esc(h?.statusText || '准备起飞！')}
          </div>
          ${
            state.phase === 'loading'
              ? `<div class="arcade-loading" id="arcade-loading-overlay">
                  <div class="arcade-spinner"></div>
                  <div>正在懒加载 ${esc(meta.engine)} 引擎…</div>
                </div>`
              : ''
          }
        </div>

        <div class="arcade-controls-bar" role="group" aria-label="车道与开火控制">
          <button class="arcade-ctrl-btn" id="arcade-ctrl-0" data-action="arcade-lane" data-lane="0">${isBlaster ? '🎯 ' : '◀ '}1 · ${esc(c0)}</button>
          <button class="arcade-ctrl-btn lane-center" id="arcade-ctrl-1" data-action="arcade-lane" data-lane="1">${isBlaster ? '🎯 ' : '▲ '}2 · ${esc(c1)}</button>
          <button class="arcade-ctrl-btn" id="arcade-ctrl-2" data-action="arcade-lane" data-lane="2">${isBlaster ? '🎯 ' : '▶ '}3 · ${esc(c2)}</button>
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
        <div style="font-size:13px;font-weight:800;color:#7dd3fc;">${esc(meta.title)} · 战绩结算</div>
        <div class="arcade-tier-badge" style="color:${r.tierColor};">${esc(r.tier)}</div>
        <div style="font-size:18px;font-weight:900;color:#f8fafc;">${esc(r.tierLabel)}</div>
        ${renderNpcBarHtml({
          themeId,
          expr: r.accuracy >= 80 ? 'hype' : 'proud',
          badge: '结算播报',
          text: state.npcLine,
          variant: 'compact',
          uid: 'arcade_result',
        })}
        <div class="arcade-result-stats">
          <div class="arcade-result-stat"><div class="k">总得分</div><div class="v">${r.score}</div></div>
          <div class="arcade-result-stat"><div class="k">答对题数</div><div class="v">${r.correct}/${r.total} (${r.accuracy}%)</div></div>
          <div class="arcade-result-stat"><div class="k">最高连击</div><div class="v">🔥 ${r.maxCombo}</div></div>
          <div class="arcade-result-stat"><div class="k">奖励到账</div><div class="v">+${r.coinsEarned} 币 / ⭐ ${r.starsEarned}</div></div>
        </div>
        <div class="arcade-result-actions">
          <button class="arcade-play-btn" data-action="arcade-replay" style="--card-accent:${meta.accent};--card-accent2:${meta.accent2};">
            🔁 再飙一局
          </button>
          <button class="btn-secondary btn-sm" data-action="arcade-brief">再看一遍简报</button>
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
    reopenBriefing,
    exitGame,
    closeAll,
    setLane: (lane) => controller?.setLane?.(lane),
    moveLane: (delta) => controller?.moveLane?.(delta),
    speakCurrent,
    mountStageIfNeeded,
    render(themeId) {
      if (state.phase === 'briefing') return renderBriefing(themeId);
      if (state.phase === 'loading' || state.phase === 'playing') return renderPlaying(themeId);
      if (state.phase === 'result') return renderResult(themeId);
      return renderHub(themeId);
    },
  };
}
