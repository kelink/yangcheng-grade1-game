import { DATA } from '../curriculum/data.ts';
import { createGameEngine, mulberry32, shuffle } from '../curriculum/engine.ts';
import type { Question, Semester, Subject, Unit } from '../types/index.ts';
import type { ArcadeGameId, ArcadeQuestion, ArcadeResult } from './types.ts';

// Skip interactive-only drills and purely SVG-image-dependent questions so every
// arcade gate question is 100% self-contained and readable inside a 2D/3D runner/shooter!
const SKIP_KINDS = new Set([
  'cn_trace',
  'en_trace',
  'en_speak',
  'cn_blend',
  'math_trace',
  'shape3d',
  'shape2d',
  'clock',
  'position',
  'math_position',
  'room_prep',
]);

function normalizeText(val: unknown): string {
  if (val && typeof val === 'object') {
    const obj = val as { value?: unknown; label?: unknown };
    return String(obj.value ?? obj.label ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return String(val ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildThreeChoices(
  answerStr: string,
  options: Array<unknown>,
  rng: () => number
): { choices: [string, string, string]; correctIndex: 0 | 1 | 2 } | null {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const opt of options) {
    const s = normalizeText(opt);
    if (!s || seen.has(s)) continue;
    seen.add(s);
    unique.push(s);
  }

  if (!seen.has(answerStr)) {
    unique.unshift(answerStr);
    seen.add(answerStr);
  }
  if (unique.length < 3) return null;

  const distractors = shuffle(
    unique.filter((s) => s !== answerStr),
    rng
  ).slice(0, 2);

  if (distractors.length < 2) return null;

  const triple = shuffle([answerStr, distractors[0], distractors[1]], rng) as [
    string,
    string,
    string,
  ];
  const correctIndex = triple.indexOf(answerStr) as 0 | 1 | 2;
  if (correctIndex < 0) return null;
  return { choices: triple, correctIndex };
}

function sanitizeHint(hint: string, answer: string): string {
  const h = normalizeText(hint);
  if (!h) return '先看清题目关键字，再锁定唯一正确答案！';
  // Guarantee zero answer leakage inside the hint string
  if (answer.length >= 2 && h.includes(answer)) {
    return '仔细观察题目条件，排除两个干扰项！';
  }
  return h;
}

function isSelfContainedQuestion(q: Question): boolean {
  const kind = String(q.kind || '');
  if (SKIP_KINDS.has(kind)) return false;

  const rawPrompt = normalizeText(q.prompt || '');
  const visual = q.visual as Record<string, unknown> | undefined;

  // For subtraction/addition picture questions like "吃掉 1 个，还剩几个？"
  // only keep them if we can show an exact equation in the prompt!
  if (kind === 'sub5' || kind === 'add5') {
    const a = visual?.a ?? visual?.start ?? visual?.left;
    const b = visual?.b ?? visual?.removed ?? visual?.eat ?? visual?.right;
    if (typeof a === 'number' && typeof b === 'number') return true;
    if (/\d\s*[+\-−＋－]\s*\d/.test(rawPrompt)) return true;
    return false;
  }

  // Filter prompts referencing missing pictures ("这个图形", "图中", "钟面")
  if (/这个图形|下图|图中|钟面|指针/.test(rawPrompt)) return false;
  return true;
}

function compactPrompt(q: Question): string {
  const kind = String(q.kind || '');
  const raw = normalizeText(q.prompt || '');
  const display = normalizeText(q.display || '');
  const speakText = normalizeText(q.speakText || '');
  const visual = q.visual as Record<string, unknown> | undefined;

  if ((kind === 'sub5' || kind === 'add5') && visual) {
    const a = visual.a ?? visual.start ?? visual.left;
    const b = visual.b ?? visual.removed ?? visual.eat ?? visual.right;
    if (typeof a === 'number' && typeof b === 'number') {
      const op = kind === 'sub5' ? '−' : '+';
      return `${a} ${op} ${b} = ?`;
    }
  }

  if (kind === 'en_listen_pick' || kind === 'en_balloon_zh') {
    if (speakText) return `英语「${speakText}」是什么意思？`;
  }
  if (kind === 'en_missing' && display) return `${raw} · ${display}`;
  if (kind === 'math_calc' && display) return display;
  if (display && display.length <= 20 && !raw.includes(display)) {
    return `${raw}：${display}`;
  }
  return raw || display || '选出正确答案';
}

export function adaptQuestionToArcade(
  q: Question,
  index: number,
  seed: number,
  fallbackUnitLabel = '一年级综合'
): ArcadeQuestion | null {
  if (!q || !isSelfContainedQuestion(q)) return null;
  const answerStr = normalizeText(q.answer);
  if (!answerStr) return null;
  const opts = Array.isArray(q.options) ? (q.options as unknown[]) : [];
  if (opts.length < 3) return null;

  const rng = mulberry32((seed + index * 7919) >>> 0);
  const built = buildThreeChoices(answerStr, opts, rng);
  if (!built) return null;

  const prompt = compactPrompt(q);
  // Guarantee answer isn't accidentally leaked verbatim in English listen prompt for meaning questions
  if (q.kind === 'en_listen_pick' && prompt.includes(answerStr)) return null;

  return {
    id: `${q.unitId || q.subject}_${q.id || q.key || index}_${index}`,
    subject: q.subject,
    unitId: String(q.unitId || ''),
    unitLabel: String(q.unitLabel || fallbackUnitLabel),
    kind: String(q.kind || 'mcq'),
    prompt,
    display: q.display ? normalizeText(q.display) : undefined,
    hint: sanitizeHint(String(q.hint || ''), answerStr),
    explain: normalizeText(q.explain || `正确答案是 ${answerStr}`),
    choices: built.choices,
    correctIndex: built.correctIndex,
    answer: answerStr,
    speakText: q.speakText ? String(q.speakText) : undefined,
    speakLang: q.speakLang ? String(q.speakLang) : q.subject === 'en' ? 'en-US' : 'zh-CN',
  };
}

export interface BuildArcadeDeckOptions {
  subject: Subject | 'mix';
  semester?: Semester;
  unitId?: string | null;
  count?: number;
  seed?: number;
}

function getEngineDeck(eng: ReturnType<typeof createGameEngine>): Question[] {
  const snap = eng.serialize() as { activeRun?: { deck?: Question[] } | null };
  return Array.isArray(snap?.activeRun?.deck) ? snap.activeRun.deck : [];
}

export function buildArcadeDeck(opts: BuildArcadeDeckOptions): {
  questions: ArcadeQuestion[];
  unitLabel: string;
} {
  const count = opts.count ?? 8;
  const seed = opts.seed ?? ((Date.now() & 0xffffff) || 12345);
  const engine = createGameEngine(DATA, { seed });

  let unitLabel = '全科巅峰混合';
  let sourceQuestions: Question[] = [];

  if (opts.unitId) {
    const unit = (DATA.UNITS as Unit[]).find((u) => u.id === opts.unitId);
    if (unit) {
      unitLabel = unit.shortTitle || unit.title;
      engine.startRun(
        {
          mode: 'unit',
          unitId: unit.id,
          length: 16,
        },
        undefined
      );
      sourceQuestions = getEngineDeck(engine);
    }
  }

  if (sourceQuestions.length === 0) {
    const mode = opts.subject === 'mix' ? 'mix' : opts.subject;
    unitLabel =
      opts.subject === 'cn'
        ? '语文一年级精选'
        : opts.subject === 'math'
          ? '数学一年级精选'
          : opts.subject === 'en'
            ? '英语一年级精选'
            : '全科巅峰混合';
    engine.startRun(
      {
        mode,
        semester: opts.semester,
        length: 16,
      },
      undefined
    );
    sourceQuestions = getEngineDeck(engine);
  }

  const adapted: ArcadeQuestion[] = [];
  const usedPrompts = new Set<string>();

  for (let i = 0; i < sourceQuestions.length && adapted.length < count; i++) {
    const item = adaptQuestionToArcade(sourceQuestions[i], i, seed, unitLabel);
    if (!item) continue;
    const dedupKey = `${item.prompt}::${item.answer}`;
    if (usedPrompts.has(dedupKey)) continue;
    usedPrompts.add(dedupKey);
    adapted.push(item);
  }

  // Fallback top-up passes across fresh seeds if a unit had many visual/trace items
  let attempt = 0;
  while (adapted.length < count && attempt < 4) {
    attempt += 1;
    const extraEngine = createGameEngine(DATA, { seed: (seed + attempt * 997) >>> 0 });
    const extraMode = opts.subject === 'mix' ? 'mix' : opts.subject;
    extraEngine.startRun({ mode: extraMode, length: 16 }, undefined);
    const extraDeck = getEngineDeck(extraEngine);
    for (let i = 0; i < extraDeck.length && adapted.length < count; i++) {
      const item = adaptQuestionToArcade(
        extraDeck[i],
        i + attempt * 100,
        seed + attempt * 997,
        unitLabel
      );
      if (!item) continue;
      const dedupKey = `${item.prompt}::${item.answer}`;
      if (usedPrompts.has(dedupKey)) continue;
      usedPrompts.add(dedupKey);
      adapted.push(item);
    }
  }

  return { questions: adapted, unitLabel };
}

export function computeBurstCoins(hits: number): number {
  return Math.min(12, Math.max(2, Math.round(Math.max(0, hits)) * 2));
}

export function computeArcadeResult(params: {
  mode?: 'quiz' | 'burst';
  hits?: number;
  gameId: ArcadeGameId;
  score: number;
  correct: number;
  wrong: number;
  total: number;
  maxCombo: number;
  durationSec: number;
  aborted?: boolean;
  subject: Subject | 'mix';
  unitId: string | null;
  unitLabel: string;
}): ArcadeResult {
  if (params.mode === 'burst') {
    const hits = Math.max(0, Math.round(params.hits ?? params.correct));
    const coinsEarned = computeBurstCoins(hits);
    const tier: ArcadeResult['tier'] = hits >= 6 ? 'SSS' : hits >= 4 ? 'SS' : hits >= 2 ? 'S' : 'A';
    return {
      mode: 'burst',
      hits,
      gameId: params.gameId,
      score: Math.max(0, Math.round(params.score)),
      correct: hits,
      wrong: params.wrong,
      total: Math.max(1, hits),
      accuracy: 100,
      maxCombo: params.maxCombo,
      tier,
      tierLabel: `突击收获 +${coinsEarned} 金币`,
      tierColor: '#10B981',
      starsEarned: 0,
      coinsEarned,
      durationSec: Math.max(1, Math.round(params.durationSec)),
      aborted: params.aborted,
      subject: params.subject,
      unitId: params.unitId,
      unitLabel: params.unitLabel,
    };
  }
  const safeTotal = Math.max(1, params.total);
  const accuracy = Math.round((params.correct / safeTotal) * 100);
  let tier: ArcadeResult['tier'] = 'B';
  let tierLabel = '萌新上号';
  let tierColor = '#94a3b8';

  if (accuracy >= 100 && params.wrong === 0 && params.correct >= 4) {
    tier = 'SSS';
    tierLabel = '教科书级封神！';
    tierColor = '#fde047';
  } else if (accuracy >= 88) {
    tier = 'SS';
    tierLabel = '全场焦点';
    tierColor = '#f472b6';
  } else if (accuracy >= 75) {
    tier = 'S';
    tierLabel = '稳稳拿捏';
    tierColor = '#38bdf8';
  } else if (accuracy >= 50) {
    tier = 'A';
    tierLabel = '渐入佳境';
    tierColor = '#34d399';
  }

  const starsEarned = params.aborted
    ? 0
    : accuracy >= 88
      ? 3
      : accuracy >= 63
        ? 2
        : params.correct >= 1
          ? 1
          : 0;
  const baseCoins = params.correct * 5;
  const comboBonus = Math.min(40, params.maxCombo * 6);
  const tierBonus =
    tier === 'SSS' ? 40 : tier === 'SS' ? 28 : tier === 'S' ? 18 : tier === 'A' ? 10 : 0;
  const coinsEarned = params.aborted ? 0 : baseCoins + comboBonus + tierBonus;

  return {
    gameId: params.gameId,
    score: Math.max(0, Math.round(params.score)),
    correct: params.correct,
    wrong: params.wrong,
    total: params.total,
    accuracy,
    maxCombo: params.maxCombo,
    tier,
    tierLabel,
    tierColor,
    starsEarned,
    coinsEarned,
    durationSec: Math.max(1, Math.round(params.durationSec)),
    aborted: params.aborted,
    subject: params.subject,
    unitId: params.unitId,
    unitLabel: params.unitLabel,
  };
}
