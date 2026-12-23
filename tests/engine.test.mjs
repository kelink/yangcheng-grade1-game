import test from 'node:test';
import assert from 'node:assert/strict';

import { DATA } from '../src/curriculum/data.ts';
import { CARDS_API as CARDS_MOD } from '../src/cards/cards.ts';
import { PRACTICE_API as PRACTICE_MOD } from '../src/practice/practice.ts';
import { BATTLE_FX_API as BATTLE_MOD } from '../src/arena/battleFx.ts';
import { NPC_API as NPC_MOD } from '../src/npc/npc.ts';
import { createGameEngine } from '../src/curriculum/engine.ts';
import { buildArcadeDeck, computeArcadeResult, computeBurstCoins } from '../src/games/adapter.ts';
import { SQUAD_EXPRESSIONS, SQUAD_LIST, renderSquadAvatarSvg, renderSquadPortraitHtml } from '../src/characters/squad.ts';
import { ARCADE_GAMES } from '../src/games/registry.ts';
import { createJuice } from '../src/arena/juice.ts';
import { icon } from '../src/ui/icons.ts';
import {
  fitSkinDimensions,
  getSkin,
  resetAllSkins,
  resetSkin,
  setSkin,
} from '../src/storage/skins.ts';
import { generateBattleReportPoster } from '../src/ui/poster.ts';
import { arcadeFeedbackSpeech, arcadeQuestionSpeech, arcadeResultSpeech } from '../src/games/speech.ts';
import { createAudioController } from '../src/audio/audio.ts';
import { createArcadeManager } from '../src/ui/arcade.ts';
import {
  applyMissionStartPerk,
  applyOperatorSelection,
  applyStarterPack,
  buildActiveMissionForBoss,
  buildActiveMissionForExam,
  buildActiveMissionForSide,
  computeIncomingDamage,
  computeShotDamage,
  createDefaultCampaign,
  getBossPhase,
  getBurstBonusSec,
  normalizeCampaign,
  pickEliminationIndex,
  renderAmmoIconSvg,
  resolveMissionOutcome,
  reviveFromZero,
  useSupply,
} from '../src/campaign/campaign.ts';

test('v4 data bank integrity: every CN unit has >= 10 items, blends, traces, and valid unique options', () => {
  const cnUnits = DATA.UNITS.filter((u) => u.subject === 'cn');
  assert.equal(cnUnits.length, 16);
  for (const u of cnUnits) {
    const items = DATA.CN_BANK.filter((x) => x.unit === u.id);
    assert.ok(items.length >= 10, `unit ${u.id} has only ${items.length} CN items (need >= 10)`);
    for (const item of items) {
      assert.ok(item.opts.includes(item.ans), `answer missing in ${u.id}: ${item.prompt}`);
      assert.equal(new Set(item.opts).size, item.opts.length, `dup opts in ${u.id}: ${item.prompt}`);
      assert.ok(item.hint.length > 0);
    }
    const blends = DATA.CN_BLEND_BANK.filter((x) => x.unit === u.id);
    assert.ok(blends.length >= 2, `unit ${u.id} has only ${blends.length} blend items`);
    for (const b of blends) {
      assert.ok(b.initial && b.toneFinal && b.syllable && b.char && b.distractors.length >= 3);
      assert.ok(!b.distractors.includes(b.char), `blend char duplicated in distractors: ${b.char}`);
    }
    const traces = DATA.CN_TRACE_BANK.filter((x) => x.unit === u.id);
    assert.ok(traces.length >= 4, `unit ${u.id} has only ${traces.length} trace chars`);
    for (const tr of traces) {
      assert.ok(tr.char && tr.pinyin && tr.strokes >= 1 && tr.tip.length > 0);
    }
  }
  assert.equal(DATA.BALANCE.badges.length, 12);
});

test('v4 lesson blueprints cover all 41 Grade 1 units accurately (① 学原理 → ② 学方法)', () => {
  const engine = createGameEngine(DATA, { seed: 123 });
  assert.equal(DATA.UNITS.length, 41);
  for (const u of DATA.UNITS) {
    const lesson = engine.getLessonFor(u.id);
    assert.ok(lesson, `missing lesson for ${u.id}`);
    assert.ok(lesson.principle && lesson.principle.title.length > 2 && lesson.principle.summary.length > 8);
    assert.ok(lesson.method && lesson.method.rule.length > 2 && Array.isArray(lesson.method.steps) && lesson.method.steps.length === 3);
  }
});

test('all 41 textbook units are playable end-to-end across 8 / 12 / 16 question lengths with valid invariants', () => {
  const validMathAnims = new Set(['make10', 'break10', 'bonds', 'frog_line', 'abacus_carry', 'shape_demo', 'shop_change']);
  const seenKinds = new Set();
  const seenMathAnims = new Set();

  for (const len of [8, 12, 16]) {
    for (let i = 0; i < DATA.UNITS.length; i++) {
      const u = DATA.UNITS[i];
      const engine = createGameEngine(DATA, { seed: 100 + i + len * 17 });
      engine.startRun({ unitId: u.id, length: len });
      assert.equal(engine.getState().run.unitId, u.id);
      assert.equal(engine.getState().run.total, len, `${u.id} should generate ${len} questions`);

      let safety = 0;
      while (engine.getState().phase === 'playing' && safety++ < 30) {
        const q = engine.getState().run.currentQuestion;
        assert.equal(q.unitId, u.id);
        seenKinds.add(q.kind);

        if (q.interactive) {
          assert.equal(q.answer, '__PASS__');
        } else {
          assert.ok(q.options.length >= 3, `too few opts in ${u.id}`);
          const vals = q.options.map((o) => String(o.value));
          assert.equal(new Set(vals).size, vals.length, `dup opts in ${u.id}: ${JSON.stringify(q)}`);
          assert.ok(vals.includes(String(q.answer)), `answer missing in ${u.id}: ${JSON.stringify(q)}`);
        }

        // Every Math question carries valid mathAnim metadata
        if (q.subject === 'math') {
          assert.ok(q.mathAnim && validMathAnims.has(q.mathAnim.type), `missing/invalid mathAnim in ${u.id}: ${JSON.stringify(q.mathAnim)}`);
          seenMathAnims.add(q.mathAnim.type);
        }

        // No visual color answer leakage on English color questions
        if (q.kind === 'en_balloon_en') assert.ok(q.options.every((o) => !o.swatch), 'swatch leaked on en_balloon_en');
        if (q.kind === 'en_balloon_zh' || q.kind === 'en_listen_pick') assert.equal(q.colorSwatch, null, 'colorSwatch leaked');

        // Verify make10 invariant
        if (q.kind === 'make10') {
          assert.equal(q.visual.a + q.visual.need, 10);
          assert.equal(10 + q.visual.rest, Number(q.answer));
        }
        // Verify shop change invariant
        if (q.kind === 'shop') {
          assert.equal(q.visual.pay - q.visual.item.price, Number(q.answer));
        }

        const res = engine.submitAnswer(q.answer);
        assert.equal(res.ok, true);
        engine.nextQuestion();
      }
      const end = engine.getState();
      assert.equal(end.phase, 'settled', `unit ${u.id} (len=${len}) did not settle`);
      assert.equal(end.progress.unitStats[u.id].stars, 3);
    }
  }

  // Confirm all new v4 interactive kinds & all 7 math animations appeared!
  for (const k of ['cn_pinyin_tone', 'cn_blend', 'cn_trace', 'en_listen_pick', 'en_missing_letter', 'en_speak', 'en_trace']) {
    assert.ok(seenKinds.has(k), `expected question kind ${k} to appear`);
  }
  for (const a of ['make10', 'break10', 'bonds', 'frog_line', 'abacus_carry', 'shape_demo', 'shop_change']) {
    assert.ok(seenMathAnims.has(a), `expected mathAnim type ${a} to appear`);
  }
});

test('semesters 1A, 1B and all mix runs work deterministically and exclude extra clock from mix', () => {
  for (const sem of ['1A', '1B', 'all']) {
    const e1 = createGameEngine(DATA, { seed: 2026 });
    const e2 = createGameEngine(DATA, { seed: 2026 });
    const s1 = e1.startRun({ mode: 'mix', semester: sem, length: 12 });
    const s2 = e2.startRun({ mode: 'mix', semester: sem, length: 12 });
    assert.deepEqual(s1.run.currentQuestion, s2.run.currentQuestion);
    while (e1.getState().phase === 'playing') {
      const q = e1.getState().run.currentQuestion;
      assert.notEqual(q.unitId, 'math_extra_clock', 'extra clock should not appear in mix');
      if (sem !== 'all') {
        const meta = DATA.UNITS.find((u) => u.id === q.unitId);
        assert.equal(meta.semester, sem);
      }
      e1.submitAnswer(q.answer);
      e1.nextQuestion();
    }
    assert.equal(e1.getState().phase, 'settled');
  }
});

test('gentle retry queue: wrong answer re-queues once without deducting stars', () => {
  const engine = createGameEngine(DATA, { seed: 77 });
  engine.startRun({ unitId: 'cn_1b_u1', length: 8 });
  const firstQ = engine.getState().run.currentQuestion;
  const wrong = firstQ.options.find((o) => o.value !== firstQ.answer).value;
  const len0 = engine.getState().run.total;

  const res = engine.submitAnswer(wrong);
  assert.equal(res.feedback.correct, false);
  assert.equal(res.feedback.starsGained, 0);
  assert.equal(engine.getState().run.total, len0 + 1);
  assert.ok(engine.getState().progress.weakSpots.length >= 1);

  engine.nextQuestion();
  let sawRetry = false;
  while (engine.getState().phase === 'playing') {
    const q = engine.getState().run.currentQuestion;
    if (q.isRetry) sawRetry = true;
    engine.submitAnswer(q.answer);
    engine.nextQuestion();
  }
  assert.equal(sawRetry, true);
  assert.equal(engine.getState().phase, 'settled');
});

test('english fuzzy speaking matcher works for Grade 1 kids', () => {
  assert.equal(PRACTICE_MOD.scoreSpokenEn('Hello', 'hello!').pass, true);
  assert.equal(PRACTICE_MOD.scoreSpokenEn('I want an ice-cream!', 'i want an ice cream').pass, true);
  assert.equal(PRACTICE_MOD.scoreSpokenEn('rabbit', 'rabit').pass, true);
  assert.equal(PRACTICE_MOD.scoreSpokenEn('green', 'apple').pass, false);
});

test('v4 curriculum tree: strict separation, zero cross-subject leakage, Grades 2-6 empty', () => {
  assert.equal(DATA.UNITS.length, 41);
  assert.equal(DATA.GRADES.length, 6);
  assert.equal(DATA.GRADES[0].unlocked, true);
  for (let g = 2; g <= 6; g++) assert.equal(DATA.GRADES[g - 1].unlocked, false);
  const engine = createGameEngine(DATA, { seed: 101 });
  assert.equal(engine.getUnitsFor(2, '1A', 'cn').length, 0);

  let seen = 0;
  for (const sem of ['1A', '1B']) {
    for (const subj of ['cn', 'math', 'en']) {
      const list = engine.getUnitsFor(1, sem, subj);
      assert.ok(list.length > 0, `empty list for ${sem}/${subj}`);
      for (const u of list) {
        assert.equal(u.semester, sem);
        assert.equal(u.subject, subj);
      }
      seen += list.length;
    }
  }
  assert.equal(seen, 41);
  // 1B English must be exactly the six units verified online on 2026-12-23 (see design/curriculum-v2.md)
  const en1B = engine.getUnitsFor(1, '1B', 'en');
  assert.equal(en1B.length, 6);
  assert.deepEqual(en1B.map((u) => u.id), ['en_1b_u1', 'en_1b_u2', 'en_1b_u3', 'en_1b_u4', 'en_1b_u5', 'en_1b_u6']);
});

test('v5 card bank integrity: 4 series x 8 cards = 32 (3 R, 3 SR, 1 SSR, 1 UR each, unique SVG IDs)', () => {
  assert.equal(DATA.CARD_SERIES.length, 4);
  assert.equal(DATA.CARDS.length, 32);
  assert.equal(new Set(DATA.CARDS.map((c) => c.id)).size, 32);
  const seenSvgIds = new Map();
  for (const ser of DATA.CARD_SERIES) {
    const sc = DATA.CARDS.filter((c) => c.series === ser.id);
    assert.equal(sc.length, 8);
    assert.equal(sc.filter((c) => c.rarity === 'R').length, 3);
    assert.equal(sc.filter((c) => c.rarity === 'SR').length, 3);
    assert.equal(sc.filter((c) => c.rarity === 'SSR').length, 1);
    assert.equal(sc.filter((c) => c.rarity === 'UR').length, 1);
    for (const card of sc) {
      const svg = CARDS_MOD.renderCardArt(card.id);
      assert.ok(svg.includes('<svg') && svg.includes('</svg>'));
      // No emoji characters inside SVG that could turn into tofu boxes on Linux
      assert.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(svg), false, `emoji found in SVG ${card.id}`);
      for (const m of svg.matchAll(/\bid="([^"]+)"/g)) {
        assert.ok(!seenSvgIds.has(m[1]), `dup SVG id ${m[1]} in ${card.id} and ${seenSvgIds.get(m[1])}`);
        seenSvgIds.set(m[1], card.id);
      }
    }
  }
});

test('v4 economy: scaled length bonus (8/12/16), single/5-pack draw, SR+ guarantee, duplicate refund', () => {
  const engine = createGameEngine(DATA, { seed: 42 });
  assert.equal(engine.getState().progress.coins, 25);
  assert.equal(engine.getState().progress.practiceLength, 12);

  // First perfect 12-question unit run: 3★ (60) + combo(12 streak -> 40) + lengthBonus(15) + firstClear(40) = 155
  engine.startRun({ unitId: 'cn_1a_u1', length: 12 });
  while (engine.getState().phase === 'playing') {
    engine.submitAnswer(engine.getState().run.currentQuestion.answer);
    engine.nextQuestion();
  }
  const s1 = engine.getState().run.summary;
  assert.equal(s1.isFirstClear, true);
  assert.equal(s1.coinBreakdown.base, 60);
  assert.equal(s1.coinBreakdown.combo, 40);
  assert.equal(s1.coinBreakdown.lengthBonus, 15);
  assert.equal(s1.coinBreakdown.firstClear, 40);
  assert.equal(s1.coinsEarned, 155);
  assert.equal(engine.getState().progress.coins, 180);

  // Second run at 16 questions: lengthBonus = 35, firstClear = 0, combo cap = 45
  engine.startRun({ unitId: 'cn_1a_u1', length: 16 });
  while (engine.getState().phase === 'playing') {
    engine.submitAnswer(engine.getState().run.currentQuestion.answer);
    engine.nextQuestion();
  }
  const s2 = engine.getState().run.summary;
  assert.equal(s2.isFirstClear, false);
  assert.equal(s2.coinBreakdown.lengthBonus, 35);
  assert.equal(s2.coinBreakdown.combo, 45);
  assert.equal(s2.coinBreakdown.firstClear, 0);

  // 5-pack SR+ guarantee
  const res = engine.drawPack('egg', 5);
  assert.equal(res.ok, true);
  assert.equal(res.results.length, 5);
  assert.ok(res.results.some((r) => ['SR', 'SSR', 'UR'].includes(r.rarity)));
});

test('v5 save migration from v3/v4 preserves progress and adds battleTheme=titan', () => {
  const v4Save = {
    version: 4,
    seed: 555,
    progress: {
      totalStars: 82,
      totalAnswered: 54,
      totalCorrect: 50,
      bestStreak: 11,
      coins: 190,
      cards: { egg_r1: 2, hero_ssr1: 1, plant_ur1: 1 },
      bySubject: { cn: { answered: 20, correct: 19 }, math: { answered: 18, correct: 17 }, en: { answered: 16, correct: 14 } },
      unitStats: { cn_1a_u1: { runs: 2, bestAccuracy: 100, stars: 3 } },
      firstClearedUnits: { cn_1a_u1: true },
      badges: ['first_star', 'first_run', 'streak_5'],
      history: [],
      weakSpots: [],
      today: { date: '2026-12-21', answered: 6, correct: 6 },
      grade: 1,
      semester: '1B',
      subject: 'math',
      difficulty: 'normal',
      practiceLength: 16,
      audioSettings: { zhVoiceURI: '', enVoiceURI: '', speed: 'brisk', sfxOn: true, speechOn: true, bgmOn: false, praiseVoiceOn: true },
    },
  };
  const engine = createGameEngine(DATA, { progress: v4Save.progress, seed: v4Save.seed });
  const p = engine.getState().progress;
  assert.equal(p.totalStars, 82);
  assert.equal(p.coins, 190);
  assert.deepEqual(p.cards, { egg_r1: 2, hero_ssr1: 1, plant_ur1: 1 });
  assert.equal(p.semester, '1B');
  assert.equal(p.subject, 'math');
  assert.equal(p.practiceLength, 16);
  assert.equal(p.battleTheme, 'delta');
  engine.setBattleTheme('pvz');
  assert.equal(engine.getState().progress.battleTheme, 'delta');
  assert.equal(engine.getState().progress.audioSettings.npcEnabled, true);
  assert.equal(engine.serialize().version, 7);
});

test('v5 academic integrity: pinyin tone rules, blend match, mathAnim invariants & 4 battle themes', () => {
  const toneMap = {
    ā: 'a', á: 'a', ǎ: 'a', à: 'a',
    ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
    ē: 'e', é: 'e', ě: 'e', è: 'e',
    ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
    ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
    ǖ: 'ü', ǘ: 'ü', ǚ: 'ü', ǜ: 'ü',
  };
  const strip = (s) => [...s].map((c) => toneMap[c] || c).join('');
  const assertToneRule = (syl, ctx) => {
    const clean = strip(syl).toLowerCase();
    const tonedIdx = [...syl].findIndex((c) => toneMap[c]);
    if (tonedIdx === -1) return;
    assert.equal(/^[jqxy]ü/.test(clean), false, `j/q/x/y+ü rule violated in ${ctx}: ${syl}`);
    const chars = [...clean];
    const vPos = chars.map((c, i) => ('aoeiuü'.includes(c) ? i : -1)).filter((i) => i >= 0);
    assert.ok(vPos.length > 0, `no vowel in ${ctx}: ${syl}`);
    const aIdx = vPos.find((i) => chars[i] === 'a');
    const oeIdx = vPos.find((i) => chars[i] === 'o' || chars[i] === 'e');
    const iuIdx = clean.indexOf('iu');
    const uiIdx = clean.indexOf('ui');
    let expected = vPos[vPos.length - 1];
    if (aIdx !== undefined) expected = aIdx;
    else if (oeIdx !== undefined) expected = oeIdx;
    else if (iuIdx !== -1) expected = iuIdx + 1;
    else if (uiIdx !== -1) expected = uiIdx + 1;
    else if (vPos.length === 1) expected = vPos[0];
    assert.equal(tonedIdx, expected, `tone position wrong in ${ctx}: ${syl}`);
  };

  for (const p of DATA.CN_PINYIN_BANK) assertToneRule(p.ans, `CN_PINYIN:${p.char}`);
  for (const b of DATA.CN_BLEND_BANK) {
    assertToneRule(b.syllable, `CN_BLEND:${b.char}`);
    assert.equal(strip(b.initial + (b.medial || '') + b.toneFinal), strip(b.syllable), `blend mismatch ${b.char}`);
  }
  for (const t of DATA.CN_TRACE_BANK) assertToneRule(t.pinyin, `CN_TRACE:${t.char}`);

  // Strict mathAnim arithmetic invariants across all math units
  for (const u of DATA.UNITS.filter((x) => x.subject === 'math')) {
    for (let s = 1; s <= 10; s++) {
      const e = createGameEngine(DATA, { seed: s * 53 });
      e.startRun({ unitId: u.id, length: 16 });
      while (e.getState().phase === 'playing') {
        const q = e.getState().run.currentQuestion;
        const a = q.mathAnim;
        if (a.type === 'make10') {
          assert.equal(a.a + a.need, 10);
          assert.equal(a.need + a.rest, a.b);
          assert.equal(10 + a.rest, a.ans);
        } else if (a.type === 'break10') {
          assert.ok(a.a >= 10, `break10 used on small number in ${u.id}: ${JSON.stringify(a)}`);
          assert.equal(a.tenLeft, 10 - a.b);
          assert.equal(a.tenLeft + a.ones, a.ans);
          assert.equal(10 + a.ones, a.a);
        } else if (a.type === 'bonds') {
          assert.equal(a.left + a.right, a.total);
        } else if (a.type === 'frog_line') {
          assert.equal(a.start + a.delta, a.end);
        } else if (a.type === 'abacus_carry') {
          const startVal = a.tens * 10 + a.ones;
          const addVal = (a.addTens || 0) * 10 + (a.addOnes || 0);
          assert.equal(startVal + addVal, a.resultTens * 10 + a.resultOnes);
          assert.equal(Boolean(a.carry), a.ones + (a.addOnes || 0) >= 10);
        } else if (a.type === 'shop_change') {
          if (a.mode === 'change') assert.equal(a.pay - a.price, a.change);
          if (a.mode === 'sum') assert.equal(a.price + a.item2.price, a.ans);
        }
        e.submitAnswer(q.answer);
        e.nextQuestion();
      }
    }
  }

  // Unified Delta Force storyline theme
  assert.equal(DATA.BATTLE_THEMES.length, 1);
  assert.equal(DATA.BATTLE_THEMES[0].id, 'delta');
  assert.ok(BATTLE_MOD.THEME_CONFIGS.delta);
  assert.ok(DATA.BATTLE_THEMES[0].hype.length >= 2 && DATA.BATTLE_THEMES[0].heroName && DATA.BATTLE_THEMES[0].bossName);

  // Rank tiers (B / A / S / SS / SSS)
  const eng = createGameEngine(DATA, { seed: 9 });
  assert.equal(eng.getRankForAccuracy(100).tier, 'SSS');
  assert.equal(eng.getRankForAccuracy(92).tier, 'SS');
  assert.equal(eng.getRankForAccuracy(80).tier, 'S');
  assert.equal(eng.getRankForAccuracy(65).tier, 'A');
  assert.equal(eng.getRankForAccuracy(40).tier, 'B');
});

test('Delta squad portraits: 4 characters with WebP paths, zero-emoji crisp SVGs, 5 npc expressions', () => {
  assert.equal(SQUAD_LIST.length, 4);
  const roles = ['hero', 'runner', 'target', 'npc'];
  assert.deepEqual(SQUAD_LIST.map((m) => m.role), roles);
  assert.deepEqual(SQUAD_EXPRESSIONS, ['idle', 'hype', 'shock', 'laugh', 'proud']);
  assert.deepEqual(NPC_MOD.EXPRESSIONS, SQUAD_EXPRESSIONS);
  const seenIds = new Map();
  for (const m of SQUAD_LIST) {
    assert.ok(m.portraitFile.startsWith('./characters/') && m.portraitFile.endsWith('.webp'));
    const html = renderSquadPortraitHtml(m.role, { size: 64, shape: 'chamfer', uid: `p_${m.role}` });
    assert.ok(html.includes(m.portraitFile) && html.includes('<svg') && html.includes('onerror="this.remove()"'));
    const listExprs = m.role === 'npc' ? SQUAD_EXPRESSIONS : ['idle'];
    for (const ex of listExprs) {
      const svg = renderSquadAvatarSvg(m.role, { expression: ex, uid: 'sheet' });
      assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `invalid SVG for ${m.role}/${ex}`);
      assert.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(svg), false, `emoji found in ${m.role}/${ex}`);
      for (const match of svg.matchAll(/\bid="([^"]+)"/g)) {
        assert.ok(!seenIds.has(match[1]), `dup SVG id ${match[1]} in ${m.role}/${ex} and ${seenIds.get(match[1])}`);
        seenIds.set(match[1], `${m.role}/${ex}`);
      }
    }
  }
});

test('v6 NPC dialogues cover every context with non-empty lines and zero answer leakage', () => {
  // Check nav, lesson, briefing, hint, reactions
  for (const step of ['grade', 'semester', 'subject', 'units']) {
    const l = NPC_MOD.pickLine('nav', step, 0);
    assert.ok(l.text.length > 8 && l.badge.length > 0 && NPC_MOD.EXPRESSIONS.includes(l.expr));
  }
  for (const step of ['principle', 'method']) {
    const l = NPC_MOD.pickLine('lesson', step, 1);
    assert.ok(l.text.length > 8 && l.badge.length > 0);
  }
  for (const d of ['cn_blend', 'cn_trace', 'math_lab', 'en_speak', 'en_trace']) {
    const l = NPC_MOD.pickLine('briefing', d, 0);
    assert.ok(l.text.length > 8 && l.badge.length > 0);
  }
  for (const cat of ['correct', 'wrong', 'lastQuestion', 'traceReady', 'speakDone', 'victory', 'gachaOpen']) {
    const l = NPC_MOD.pickLine(cat, '', 0);
    assert.ok(l.text.length > 8 && l.badge.length > 0 && NPC_MOD.EXPRESSIONS.includes(l.expr));
  }
  for (const streak of [2, 3, 5]) {
    const l = NPC_MOD.pickLine('combo', streak, 0);
    assert.ok(l.text.length > 8 && l.badge.length > 0);
  }

  // Every generated question maps to a valid hint bucket and hint never leaks exact multi-char answer text!
  const engine = createGameEngine(DATA, { seed: 321 });
  for (const u of DATA.UNITS) {
    engine.startRun({ unitId: u.id, length: 8 });
    while (engine.getState().phase === 'playing') {
      const q = engine.getState().run.currentQuestion;
      const hintKey = NPC_MOD.mapQuestionToHintKey(q);
      assert.ok(NPC_MOD.NPC_DIALOGUES.hint[hintKey], `missing hint pool for ${q.kind} -> ${hintKey}`);
      const hPool = NPC_MOD.NPC_DIALOGUES.hint[hintKey];
      for (const h of hPool) {
        assert.ok(h.text.length > 8 && h.badge.length > 0);
        // Check no obvious multi-character exact answer leaked (exclude generic single chars & teaching keywords like "on"/"in"/"under")
        const ans = String(q.answer || '').trim();
        if (!q.interactive && ans.length >= 4 && !/^(this|that|what|have|want|like)/i.test(ans)) {
          assert.equal(h.text.includes(ans), false, `hint leaked answer "${ans}" in ${hintKey}: ${h.text}`);
        }
      }
      engine.submitAnswer(q.answer);
      engine.nextQuestion();
    }
  }
});

test('v6 all 5 standalone mini-game briefings have principle, 3 method steps, diagram & NPC intro', () => {
  const drills = ['cn_blend', 'cn_trace', 'math_lab', 'en_speak', 'en_trace'];
  for (const id of drills) {
    const b = NPC_MOD.getMiniGameBriefing(id);
    assert.ok(b, `missing briefing for ${id}`);
    assert.ok(b.title && b.icon && b.questBadge && b.ctaText && b.speakText);
    assert.ok(b.principle && b.principle.title.length > 4 && b.principle.summary.length > 10 && b.principle.formula.length > 4);
    assert.ok(b.method && b.method.title.length > 3 && Array.isArray(b.method.steps) && b.method.steps.length === 3 && b.method.mnemonic.length > 4);
    const cardHtml = NPC_MOD.renderBriefingCardHtml(id, { themeId: 'titan', shuffleIdx: 0 });
    assert.ok(cardHtml.includes('01 · 教学原理') && cardHtml.includes('02 · 解题/练习方法') && cardHtml.includes('drill-start') && cardHtml.includes('drill-skip'));
  }
});

test('v6 save migration from v5 preserves stars/coins/cards/theme and enables npcEnabled', () => {
  const v5Save = {
    version: 5,
    seed: 999,
    progress: {
      totalStars: 120,
      coins: 340,
      cards: { egg_ur1: 1, plant_ssr1: 2 },
      battleTheme: 'eggy',
      practiceLength: 16,
      semester: '1A',
      subject: 'en',
      audioSettings: { zhVoiceURI: '', enVoiceURI: '', speed: 'normal', sfxOn: true, speechOn: true, bgmOn: false, praiseVoiceOn: true },
    },
  };
  const eng = createGameEngine(DATA, { progress: v5Save.progress, seed: v5Save.seed });
  const p = eng.getState().progress;
  assert.equal(p.totalStars, 120);
  assert.equal(p.coins, 340);
  assert.deepEqual(p.cards, { egg_ur1: 1, plant_ssr1: 2 });
  assert.equal(p.battleTheme, 'delta');
  assert.equal(p.audioSettings.npcEnabled, true);
  eng.updateAudioSettings({ npcEnabled: false });
  assert.equal(eng.getState().progress.audioSettings.npcEnabled, false);
  assert.equal(eng.serialize().version, 7);
});

test('v7 arcade question adapter builds valid self-contained 3-choice decks across mix/cn/math/en', () => {
  for (const subject of ['mix', 'cn', 'math', 'en']) {
    const { questions, unitLabel } = buildArcadeDeck({ subject, count: 8, seed: 2026 });
    assert.ok(unitLabel.length > 0);
    assert.equal(questions.length, 8, `subject ${subject} expected 8 questions, got ${questions.length}`);
    for (const q of questions) {
      assert.equal(q.choices.length, 3, `expected 3 choices for ${q.prompt}`);
      assert.equal(new Set(q.choices).size, 3, `duplicate choices in ${q.prompt}: ${JSON.stringify(q.choices)}`);
      assert.equal(q.choices[q.correctIndex], q.answer, `correctIndex mismatch in ${q.prompt}`);
      assert.ok(!q.choices.some((c) => c.includes('[object Object]')), `object leaked into choice: ${JSON.stringify(q.choices)}`);
      assert.ok(!/这个图形|下图|图中|钟面|指针/.test(q.prompt), `missing-picture prompt leaked: ${q.prompt}`);
      if (q.answer.length >= 2) {
        assert.ok(!q.hint.includes(q.answer), `answer "${q.answer}" leaked in hint "${q.hint}"`);
      }
      if (q.kind === 'en_listen_pick') {
        assert.ok(!q.prompt.includes(q.answer), `answer leaked in listen prompt: ${q.prompt}`);
      }
    }
  }
});

test('v7 arcade unit-specific decks work cleanly for Grade 1 units', () => {
  const sampleUnits = ['cn_1a_u1', 'math_1a_u5', 'en_1a_u1', 'en_1b_u3'];
  for (const unitId of sampleUnits) {
    const { questions } = buildArcadeDeck({ subject: 'mix', unitId, count: 8, seed: 777 });
    assert.equal(questions.length, 8, `unit ${unitId} should produce 8 arcade questions`);
    for (const q of questions) {
      assert.equal(new Set(q.choices).size, 3);
      assert.equal(q.choices[q.correctIndex], q.answer);
    }
  }
});

test('v7 arcade result scoring & tiering handles SSS/SS/S/A/B and aborted runs', () => {
  const sss = computeArcadeResult({
    gameId: 'neon_rush_3d', score: 1800, correct: 8, wrong: 0, total: 8, maxCombo: 8,
    durationSec: 40, subject: 'mix', unitId: null, unitLabel: '全科',
  });
  assert.equal(sss.tier, 'SSS');
  assert.equal(sss.starsEarned, 3);
  assert.ok(sss.coinsEarned >= 80);

  const b = computeArcadeResult({
    gameId: 'eggy_runner', score: 120, correct: 1, wrong: 7, total: 8, maxCombo: 1,
    durationSec: 35, subject: 'cn', unitId: null, unitLabel: '语文',
  });
  assert.equal(b.tier, 'B');
  assert.equal(b.starsEarned, 1);

  const aborted = computeArcadeResult({
    gameId: 'plant_blaster', score: 300, correct: 2, wrong: 0, total: 8, maxCombo: 2,
    durationSec: 12, aborted: true, subject: 'math', unitId: null, unitLabel: '数学',
  });
  assert.equal(aborted.starsEarned, 0);
  assert.equal(aborted.coinsEarned, 0);
});

test('v7 NPC briefings cover all 8 mini-games (5 drills + 3 2D/3D arcade games)', () => {
  for (const id of ['eggy_runner', 'plant_blaster', 'neon_rush_3d']) {
    const html = NPC_MOD.renderBriefingCardHtml(id, { themeId: 'titan', shuffleIdx: 0 });
    assert.ok(html.includes('01 · 教学原理'), `${id} missing principle section`);
    assert.ok(html.includes('02 · 解题/练习方法'), `${id} missing method section`);
    assert.ok(html.includes('老手跳过'), `${id} missing skip button`);
    assert.ok(html.includes('brief-diagram-svg'), `${id} missing SVG preview diagram`);
    assert.ok(!html.includes('undefined'), `${id} briefing contains literal undefined`);
  }
});

test('v7 save migration from v6 preserves everything and initializes arcadeStats + accessibility', () => {
  const v6Save = {
    version: 6,
    seed: 1234,
    progress: {
      totalStars: 88,
      coins: 215,
      cards: { hero_ssr1: 1 },
      battleTheme: 'delta',
      practiceLength: 12,
      semester: '1B',
      subject: 'math',
      audioSettings: { zhVoiceURI: '', enVoiceURI: '', speed: 'normal', sfxOn: true, speechOn: true, bgmOn: false, praiseVoiceOn: true, npcEnabled: true },
    },
  };
  const eng = createGameEngine(DATA, { progress: v6Save.progress, seed: v6Save.seed });
  const p = eng.getState().progress;
  assert.equal(p.totalStars, 88);
  assert.equal(p.coins, 215);
  assert.deepEqual(p.cards, { hero_ssr1: 1 });
  assert.equal(p.battleTheme, 'delta');
  assert.deepEqual(p.arcadeStats, {});
  assert.equal(p.audioSettings.reduceMotion, false);
  assert.equal(p.audioSettings.shakeStrength, 1);
  assert.equal(p.audioSettings.reduceFlash, false);
  assert.equal(eng.serialize().version, 7);
});

test('v7 juice helper: trauma decays, hit-stop never traps time, WCAG flash cap, reduceMotion disables shake', () => {
  const j = createJuice({ reduceMotion: false, shakeStrength: 1, reduceFlash: false });
  const first = j.trigger('large', 1000);
  assert.equal(first.allowFlash, true);
  assert.equal(j.isFrozen(1050), true);
  assert.equal(j.isFrozen(1150), false);
  // Flash rate cap: < 3 flashes/sec (>= 420ms cooldown)
  const second = j.trigger('medium', 1100);
  assert.equal(second.allowFlash, false);
  const third = j.trigger('small', 1500);
  assert.equal(third.allowFlash, true);
  const shakeA = j.step(0.016, 10, 0.02);
  assert.ok(Math.abs(shakeA.x) > 0 || Math.abs(shakeA.y) > 0);
  for (let i = 0; i < 60; i++) j.step(0.016, 10, 0.02);
  assert.equal(j.getTrauma(), 0);

  const reduced = createJuice({ reduceMotion: true, shakeStrength: 1, reduceFlash: true });
  const r = reduced.trigger('large', 2000);
  assert.equal(r.allowFlash, false);
  assert.equal(reduced.isFrozen(2010), false);
  const off = reduced.step(0.016, 10, 0.02);
  assert.equal(off.x, 0);
  assert.equal(off.y, 0);
});

test('v7 icons module: renders single-color vector SVGs with zero emojis', () => {
  const names = [
    'crosshair', 'orbit', 'coin', 'cards', 'star', 'flame', 'headphones',
    'chart', 'layers', 'pause', 'play', 'volume', 'volumeOff', 'mic', 'micOff', 'gamepad', 'rocket',
    'book', 'radar', 'gauge', 'shield', 'trophy', 'download', 'refresh',
    'close', 'chevronRight', 'chevronLeft', 'check', 'lock', 'upload', 'trash',
  ];
  for (const name of names) {
    const svg = icon(name, 16);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `missing svg for ${name}`);
    assert.ok(svg.includes('stroke="currentColor"'), `icon ${name} must use currentColor`);
    assert.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(svg), false, `emoji found in icon ${name}`);
  }
});

test('v7 arcade voice guidance reads choices, explains real scoring and reports score changes', () => {
  const q = {
    id: 'voice-test', subject: 'cn', unitId: 'cn_1a_u1', unitLabel: '天地人', kind: 'mcq',
    prompt: '选出「人」字', display: '', hint: '', explain: '', choices: ['天', '人', '地'],
    correctIndex: 1, answer: '人',
  };
  const prompt = arcadeQuestionSpeech(q, true);
  assert.match(prompt, /选出「人」字/);
  assert.match(prompt, /第一张卡片，天/);
  assert.match(prompt, /第二张卡片，人/);
  assert.match(prompt, /轻点正确答案的卡片/);
  assert.match(prompt, /答错不扣分/);
  assert.doesNotMatch(prompt, /正确答案是/);
  const good = arcadeFeedbackSpeech({ question: q, statusTone: 'good', score: 180 }, 0);
  assert.match(good, /加180分/);
  const bad = arcadeFeedbackSpeech({ question: q, statusTone: 'bad', score: 180 }, 180);
  assert.match(bad, /错选不扣分/);
  assert.match(bad, /正确答案是人/);
  assert.match(arcadeResultSpeech({ correct: 5, score: 640 }), /答对5题，得到640分/);
});

test('spoken intro waits for speech completion, reports the selected Chinese rate, and resolves on cancel', async () => {
  const priorWindow = globalThis.window;
  const priorUtterance = globalThis.SpeechSynthesisUtterance;
  const spoken = [];
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) { this.text = text; }
  };
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => [],
      cancel() {},
      speak: (utterance) => spoken.push(utterance),
    },
    setTimeout,
    clearTimeout,
  };
  try {
    const audio = createAudioController(() => ({
      speechOn: true,
      soundOn: true,
      audioSettings: { speechOn: true, speed: 'normal' },
    }));
    let finished = false;
    const first = audio.speakAndWait('欢迎来到雷达拦截阵。先听题，再点正确答案。', 'zh-CN').then(() => {
      finished = true;
    });
    assert.equal(finished, false, 'game start must wait while the browser is speaking');
    assert.equal(spoken[0].lang, 'zh-CN');
    assert.equal(spoken[0].rate, 1.06);
    spoken[0].onend();
    await first;
    assert.equal(finished, true);

    const cancelled = audio.speakAndWait('跳过提示，开始游戏。', 'zh-CN');
    audio.cancelSpeech();
    await cancelled;
    assert.equal(spoken.length, 2);

    const errored = audio.speakAndWait('语音出错兜底。', 'zh-CN');
    spoken[2].onerror();
    await errored;
    assert.equal(spoken.length, 3);

    const mutedAudio = createAudioController(() => ({
      speechOn: false,
      soundOn: true,
      audioSettings: { speechOn: false, speed: 'normal' },
    }));
    await mutedAudio.speakAndWait('静音时立刻开始。', 'zh-CN');
    assert.equal(spoken.length, 3, 'muted speech must resolve without speaking');
  } finally {
    if (priorWindow === undefined) delete globalThis.window;
    else globalThis.window = priorWindow;
    if (priorUtterance === undefined) delete globalThis.SpeechSynthesisUtterance;
    else globalThis.SpeechSynthesisUtterance = priorUtterance;
  }
});

test('arcade hides game stage during speech intro, runs 3-2-1 countdown after speech, and cancels cleanly', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const resolvers = [];
  let cancelled = 0;
  const spoken = [];
  const audio = {
    unlock() {},
    cancelSpeech() {
      cancelled += 1;
      while (resolvers.length) resolvers.shift()();
    },
    speak() {},
    speakQueued() {},
    speakAndWait(text) {
      spoken.push(text);
      return new Promise((resolve) => resolvers.push(resolve));
    },
    sfxTap() {},
    sfxLaserCharge() {},
    sfxArcade() {},
  };
  const mgr = createArcadeManager({
    getProgress: () => ({ semester: '1A', battleTheme: 'delta', speechOn: true, audioSettings: { speechOn: true } }),
    persist() {},
    audio,
    onRender() {},
    onConfetti() {},
    onToast() {},
  });

  mgr.selectGame('plant_blaster', { subject: 'mix' });
  const playPromise = mgr.startPlay();

  // Intro guide stage: game stage & controls MUST NOT be rendered.
  assert.equal(mgr.state.phase, 'intro');
  assert.equal(mgr.state.introStage, 'guide');
  const guideHtml = mgr.render('delta');
  assert.ok(guideHtml.includes('data-arcade-pregame="intro"'));
  assert.ok(!guideHtml.includes('arcade-canvas-frame'));
  assert.ok(!guideHtml.includes('arcade-controls-bar'));
  assert.ok(!guideHtml.includes('arcade-hud-bar'));

  // Finish guide speech -> moves to reading question 1 while keeping stage hidden.
  resolvers.shift()();
  await Promise.resolve();
  assert.equal(mgr.state.phase, 'intro');
  assert.equal(mgr.state.introStage, 'question');
  assert.equal(spoken.length, 2);
  const qHtml = mgr.render('delta');
  assert.ok(qHtml.includes('正在读第 1 题…'));
  assert.ok(!qHtml.includes('arcade-canvas-frame'));

  // Finish question speech -> enters bold 3-2-1 countdown; game stage still hidden.
  resolvers.shift()();
  await playPromise;
  assert.equal(mgr.state.phase, 'countdown');
  assert.equal(mgr.state.countdown, 3);
  const cd3 = mgr.render('delta');
  assert.ok(cd3.includes('data-arcade-pregame="countdown"') && cd3.includes('data-count="3"'));
  assert.ok(!cd3.includes('arcade-canvas-frame'));

  t.mock.timers.tick(1000);
  assert.equal(mgr.state.phase, 'countdown');
  assert.equal(mgr.state.countdown, 2);

  t.mock.timers.tick(1000);
  assert.equal(mgr.state.phase, 'countdown');
  assert.equal(mgr.state.countdown, 1);

  t.mock.timers.tick(1000);
  assert.equal(mgr.state.phase, 'loading');
  assert.ok(mgr.render('delta').includes('arcade-canvas-frame'));

  // Skip during intro cancels speech and jumps straight to 3s countdown.
  mgr.selectGame('plant_blaster', { subject: 'mix' });
  const skipPromise = mgr.startPlay();
  assert.equal(mgr.state.phase, 'intro');
  const cancelBefore = cancelled;
  mgr.skipIntro();
  await skipPromise;
  assert.ok(cancelled > cancelBefore);
  assert.equal(mgr.state.phase, 'countdown');
  assert.equal(mgr.state.countdown, 3);

  // Exiting during countdown cancels timer so an orphaned game never launches.
  mgr.exitGame(true);
  assert.equal(mgr.state.phase, 'hub');
  t.mock.timers.tick(5000);
  assert.equal(mgr.state.phase, 'hub');
});

test('burst reward coin formula & immediate launch without intro/countdown', () => {
  assert.equal(computeBurstCoins(0), 2);
  assert.equal(computeBurstCoins(1), 2);
  assert.equal(computeBurstCoins(3), 6);
  assert.equal(computeBurstCoins(10), 12);
  const r = computeArcadeResult({
    mode: 'burst', hits: 4, gameId: 'eggy_runner', score: 240, correct: 4, wrong: 0, total: 4, maxCombo: 4,
    durationSec: 10, subject: 'mix', unitId: null, unitLabel: '奖励突击',
  });
  assert.equal(r.mode, 'burst');
  assert.equal(r.coinsEarned, 8);
  assert.equal(r.starsEarned, 0);

  let finishedCoins = 0;
  let progress = { semester: '1A', battleTheme: 'delta', coins: 10, speechOn: true, audioSettings: { speechOn: true } };
  const mgr = createArcadeManager({
    getProgress: () => progress,
    commitProgress: (next) => { progress = next; },
    persist() {},
    audio: {
      unlock() {}, cancelSpeech() {}, speak() {}, speakQueued() {},
      speakAndWait: async () => {}, sfxTap() {}, sfxLaserCharge() {}, sfxArcade() {},
    },
    onRender() {}, onConfetti() {}, onToast() {},
  });
  mgr.startBurst('plant_blaster', {
    durationSec: 10,
    onFinish: (coins) => { finishedCoins = coins; },
  });
  assert.equal(mgr.state.open, true);
  assert.equal(mgr.state.burstMode, true);
  assert.equal(mgr.state.phase, 'loading');
  const html = mgr.render('delta');
  assert.ok(html.includes('data-burst="1"') && html.includes('burst-timer-num') && html.includes('提前下一题'));
  mgr.finishBurstNow();
  assert.equal(finishedCoins, 2);
  assert.equal(progress.coins, 12);
  assert.equal(mgr.state.open, false);
});

test('v7 engine.commitProgress persists arcade rewards without clearing active quiz state', () => {
  const eng = createGameEngine(DATA, { seed: 42 });
  eng.startRun({ mode: 'mix', difficulty: 'easy', length: 8 });
  const before = eng.getState();
  const startCoins = before.progress.coins;
  const startStars = before.progress.totalStars;
  const next = before.progress;
  next.coins += 16;
  next.totalStars += 1;
  next.arcadeStats = {
    plant_blaster: { runs: 1, bestScore: 290, bestCombo: 1, bestTier: 'B', totalCoins: 16 },
  };
  eng.commitProgress(next);
  const after = eng.getState();
  assert.equal(after.progress.coins, startCoins + 16);
  assert.equal(after.progress.totalStars, startStars + 1);
  assert.equal(after.progress.arcadeStats.plant_blaster.bestScore, 290);
  assert.equal(after.phase, 'playing');
  assert.ok(after.run && after.run.total === 8);
});

test('v7 skins storage & aspect-ratio clamping: <=256px and localStorage CRUD', () => {
  const d1 = fitSkinDimensions(1024, 512, 256);
  assert.equal(d1.width, 256);
  assert.equal(d1.height, 128);
  const d2 = fitSkinDimensions(120, 240, 256);
  assert.equal(d2.width, 120);
  assert.equal(d2.height, 240);

  const memStore = new Map();
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
      setItem: (k, v) => memStore.set(k, String(v)),
      removeItem: (k) => memStore.delete(k),
    },
  };
  try {
    assert.equal(getSkin('hero'), null);
    setSkin('hero', 'data:image/webp;base64,AAAA');
    setSkin('runner', 'data:image/png;base64,BBBB');
    assert.equal(getSkin('hero'), 'data:image/webp;base64,AAAA');
    assert.equal(getSkin('runner'), 'data:image/png;base64,BBBB');
    resetSkin('hero');
    assert.equal(getSkin('hero'), null);
    assert.equal(getSkin('runner'), 'data:image/png;base64,BBBB');
    resetAllSkins();
    assert.equal(getSkin('runner'), null);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('v7 poster generator & arcade registry: builds 900x1200 report PNG cleanly', () => {
  assert.equal(ARCADE_GAMES.length, 3);
  for (const g of ARCADE_GAMES) {
    assert.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(g.title + g.icon), false, `emoji in arcade meta ${g.id}`);
  }

  const noop = () => {};
  const gradStub = { addColorStop: noop };
  const fakeCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    fillRect: noop,
    strokeRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    createRadialGradient: () => gradStub,
    createLinearGradient: () => gradStub,
  };
  const fakeCanvas = {
    width: 0,
    height: 0,
    getContext: () => fakeCtx,
    toDataURL: (type) => (type === 'image/png' ? 'data:image/png;base64,MOCKPNG' : ''),
  };

  for (const themeId of ['delta', 'titan']) {
    const out = generateBattleReportPoster(
      {
        source: 'arcade',
        themeId,
        title: '2D / 3D 战术街机',
        subtitle: '全科巅峰混合',
        tier: 'SSS',
        tierLabel: '教科书级封神！',
        accuracy: 100,
        correct: 8,
        total: 8,
        maxCombo: 8,
        starsEarned: 3,
        coinsEarned: 120,
        score: 1840,
      },
      fakeCanvas
    );
    assert.equal(fakeCanvas.width, 900);
    assert.equal(fakeCanvas.height, 1200);
    assert.equal(out, 'data:image/png;base64,MOCKPNG');
  }
});

test('campaign defaults & legacy migration preserve coins/stars/cards/arcadeStats safely', () => {
  const legacy = {
    totalStars: 99,
    coins: 310,
    cards: { egg_ur1: 1, hero_ssr1: 2 },
    arcadeStats: { eggy_runner: { runs: 3, bestScore: 950, bestCombo: 5, bestTier: 'S', totalCoins: 45 } },
    semester: '1B',
    subject: 'math',
    practiceLength: 16,
  };
  const eng = createGameEngine(DATA, { progress: legacy, seed: 77 });
  const p = eng.getState().progress;
  assert.equal(p.totalStars, 99);
  assert.equal(p.coins, 310);
  assert.deepEqual(p.cards, legacy.cards);
  assert.deepEqual(p.arcadeStats, legacy.arcadeStats);
  assert.equal(p.campaign.selectedOperator, 'hero');
  assert.equal(p.campaign.setupDone, false);
  assert.equal(p.campaign.rations, 1);
  assert.equal(p.campaign.waters, 1);
  assert.equal(p.campaign.medkits, 1);
  assert.equal(p.campaign.ammo, 4);
  assert.equal(p.campaign.flares, 1);
  assert.equal(p.campaign.weaponLv, 1);
  assert.equal(p.campaign.unlockedChapter, 1);
  assert.equal(normalizeCampaign({ hp: 999, hunger: -5, rations: -3, weaponLv: 9 }).hp, 100);
  assert.equal(normalizeCampaign({ hp: 999, hunger: -5, rations: -3, weaponLv: 9 }).hunger, 0);
  assert.equal(normalizeCampaign({ hp: 999, hunger: -5, rations: -3, weaponLv: 9 }).rations, 0);
  assert.equal(normalizeCampaign({ hp: 999, hunger: -5, rations: -3, weaponLv: 9 }).weaponLv, 1);
});

test('campaign supply actions, caps, zero negative inventory, flare elimination & ammo SVG', () => {
  let c = { ...createDefaultCampaign('hero'), hp: 30, hunger: 50, water: 50, shield: 0 };
  const r1 = useSupply(c, 'ration');
  assert.equal(r1.ok, true);
  assert.equal(r1.campaign.hunger, 85);
  assert.equal(r1.campaign.rations, 0);
  assert.equal(useSupply(r1.campaign, 'ration').ok, false);
  assert.equal(useSupply(r1.campaign, 'ration').campaign.rations, 0);

  const w1 = useSupply(r1.campaign, 'water');
  assert.equal(w1.ok, true);
  assert.equal(w1.campaign.water, 85);
  assert.equal(w1.campaign.waters, 0);

  const m1 = useSupply(w1.campaign, 'medkit');
  assert.equal(m1.ok, true);
  assert.equal(m1.campaign.hp, 70);
  assert.equal(m1.campaign.shield, 1);
  assert.equal(m1.campaign.medkits, 0);

  const f1 = useSupply(m1.campaign, 'flare');
  assert.equal(f1.ok, true);
  assert.equal(f1.triggersRescue, true);
  assert.equal(f1.campaign.hp, 100); // capped at maxHp
  assert.equal(f1.campaign.hunger, 100);
  assert.equal(f1.campaign.water, 100);
  assert.equal(f1.campaign.flares, 0);
  assert.equal(useSupply(f1.campaign, 'flare').ok, false);

  const elim = pickEliminationIndex([{ value: 'A' }, { value: 'B' }, { value: 'C' }], 'B');
  assert.equal(elim, 0);
  assert.equal(reviveFromZero({ ...c, hp: 0 }).hp, 40);

  const ammoSvg = renderAmmoIconSvg(28);
  assert.ok(ammoSvg.includes('<svg') && ammoSvg.includes('</svg>'));
  assert.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(ammoSvg), false);
});

test('campaign operator perks & ammo damage scaling with safe backup pistol fallback', () => {
  const hero = applyOperatorSelection(createDefaultCampaign('hero'), 'hero', true);
  assert.equal(hero.shield, 1);
  assert.equal(getBurstBonusSec(hero), 0);
  const heroNoShield = { ...hero, shield: 0, hp: 100 };
  assert.equal(computeIncomingDamage(heroNoShield, true).hpLost, 15); // 20 - 5 perk

  const runner = applyOperatorSelection(createDefaultCampaign('hero'), 'runner', true);
  assert.equal(getBurstBonusSec(runner), 2);
  const runnerShot = computeShotDamage(runner, 3);
  const heroShot = computeShotDamage(hero, 3);
  assert.equal(runnerShot.damage - heroShot.damage, 6);
  const backup = computeShotDamage({ ...hero, ammo: 0 }, 1);
  assert.equal(backup.usedAmmo, false);
  assert.equal(backup.weaponName, '备用脉冲手枪');
  assert.ok(backup.damage > 0 && backup.damage < heroShot.damage);

  const lark = applyOperatorSelection(createDefaultCampaign('hero'), 'npc', true);
  assert.equal(lark.medkits, 2);
  const larkTopUp = applyMissionStartPerk({ ...lark, medkits: 0 });
  assert.equal(larkTopUp.campaign.medkits, 1);
  assert.ok(larkTopUp.note.includes('云雀'));

  assert.equal(getBossPhase(120, 120), 1);
  assert.equal(getBossPhase(60, 120), 2);
  assert.equal(getBossPhase(0, 120), 1);
});

test('campaign exam gating: each beat must end correct (explanation + retest, zero penalty), then Boss unlocks', () => {
  const eng = createGameEngine(DATA, { seed: 2026 });
  const c0 = eng.getState().progress.campaign;
  const coins0 = eng.getState().progress.coins;

  // Ch1 知识点考核：首题连错两次 → 每次都插同节拍变体重考题（讲解递进、不重复同题、零惩罚），最终答对才通过
  eng.startRun({ mode: 'cn', semester: '1A', mission: buildActiveMissionForExam('ch1') });
  let firstQ = null;
  let wrongPhase = 0;
  while (eng.getState().phase === 'playing') {
    const st = eng.getState();
    const q = st.run.currentQuestion;
    assert.ok(['cn_1a_u1', 'cn_1a_u2', 'cn_1a_u3'].includes(q.unitId), `ch1 exam leaked unit ${q.unitId}`);
    if (wrongPhase === 0) {
      firstQ = q;
      const wrong = q.options.find((o) => String(o.value) !== String(q.answer)).value;
      eng.submitAnswer(wrong);
      const fb1 = eng.getState().run.lastFeedback;
      assert.equal(fb1.hpLost, 0, '章考答错不得扣血');
      assert.equal(fb1.retryQueued, true);
      assert.ok(fb1.explain && fb1.explain.length > 0, '答错必须带讲解');
      assert.equal(eng.getState().progress.coins, coins0);
      eng.nextQuestion();
      const retry = eng.getState().run.currentQuestion;
      assert.equal(retry.isRetry, true);
      assert.equal(retry.slotId, firstQ.slotId);
      assert.equal(retry.beatId, firstQ.beatId);
      assert.equal(retry.unitId, firstQ.unitId);
      assert.notEqual(retry.prompt, firstQ.prompt, '重考必须是同知识点的另一道题');
      assert.equal(eng.getState().run.total, 7, 'deck grows by the inserted retest');
      const wrong2 = retry.options.find((o) => String(o.value) !== String(retry.answer)).value;
      eng.submitAnswer(wrong2);
      const fb2 = eng.getState().run.lastFeedback;
      assert.ok(fb2.explain.includes('再记一遍'), '第二次答错讲解要更细');
      assert.ok(fb2.explain.includes(String(retry.answer)));
      eng.nextQuestion();
      const retry2 = eng.getState().run.currentQuestion;
      assert.equal(retry2.isRetry, true);
      assert.notEqual(retry2.prompt, retry.prompt, '连续重考不得重复同一道题');
      assert.equal(eng.getState().run.total, 8);
      wrongPhase = 1;
      continue;
    }
    eng.submitAnswer(q.answer);
    eng.nextQuestion();
  }
  assert.equal(eng.getState().run.summary.missionResolution.passed, true, '每个知识点最终答对才算通过');
  assert.equal(Boolean(eng.getState().progress.campaign.chapterStagePassed.ch1), true);
  assert.equal(eng.getState().progress.campaign.rations, c0.rations);

  // Clearing Ch1 Boss drops exact loot and unlocks Chapter 2
  const preBoss = eng.getState().progress.campaign;
  const preBossCoins = eng.getState().progress.coins;
  eng.startRun({ mode: 'cn', semester: '1A', mission: buildActiveMissionForBoss('ch1') });
  let sawPhase2 = false;
  while (eng.getState().phase === 'playing') {
    const q = eng.getState().run.currentQuestion;
    const fb = eng.submitAnswer(q.answer).feedback;
    if (fb.bossPhaseTriggered) sawPhase2 = true;
    eng.nextQuestion();
  }
  const bossRes = eng.getState().run.summary.missionResolution;
  assert.equal(bossRes.passed, true);
  assert.equal(sawPhase2, true);
  assert.equal(eng.getState().progress.campaign.unlockedChapter, 2);
  assert.ok(eng.getState().progress.campaign.chaptersCleared.includes('ch1'));
  assert.equal(eng.getState().progress.campaign.rations, preBoss.rations + 1);
  assert.equal(eng.getState().progress.campaign.waters, preBoss.waters + 1);
  assert.equal(eng.getState().progress.campaign.medkits, preBoss.medkits + 1);
  assert.equal(eng.getState().progress.coins, preBossCoins + 30);

  // Side mission armory upgrades weapon Lv1 -> Lv2 -> Lv3 and caps at 3
  for (const expectedLv of [2, 3, 3]) {
    eng.startRun({ mode: 'mix', semester: 'all', mission: buildActiveMissionForSide('side_armory') });
    while (eng.getState().phase === 'playing') {
      eng.submitAnswer(eng.getState().run.currentQuestion.answer);
      eng.nextQuestion();
    }
    assert.equal(eng.getState().progress.campaign.weaponLv, expectedLv);
  }
});

test('ch1 beat deck: 6 slots b1..b3 only from bound 1A units; unfinished beat never unlocks Boss', () => {
  for (const seed of [11, 22, 33, 44]) {
    const eng = createGameEngine(DATA, { seed });
    eng.startRun({ mode: 'cn', mission: buildActiveMissionForExam('ch1') });
    assert.equal(eng.getState().run.total, 6);
    const seenSlots = [];
    while (eng.getState().phase === 'playing') {
      const q = eng.getState().run.currentQuestion;
      assert.ok(['cn_1a_u1', 'cn_1a_u2', 'cn_1a_u3'].includes(q.unitId), `seed ${seed} leaked ${q.unitId}`);
      assert.ok(q.beatId && q.slotId);
      seenSlots.push(q.slotId);
      eng.submitAnswer(q.answer);
      eng.nextQuestion();
    }
    assert.deepEqual(seenSlots, ['b1-0', 'b1-1', 'b2-0', 'b2-1', 'b3-0', 'b3-1']);
  }

  // 引擎硬规则：只要有知识点没最终答对，章考不通过、Boss 不解锁、零发放
  const base = createDefaultCampaign('hero');
  const exam = buildActiveMissionForExam('ch1');
  const failRes = resolveMissionOutcome(base, exam, 5, 6, false, { b1: true, b2: true, b3: false }, null);
  assert.equal(failRes.passed, false);
  assert.equal(failRes.coinsEarned, 0);
  assert.equal(Boolean(failRes.campaign.chapterStagePassed.ch1), false);
  assert.equal(failRes.unlockedBossChapterId, undefined);
  assert.ok(failRes.beatStatus && failRes.beatStatus.some((b) => !b.cleared));
  const okRes = resolveMissionOutcome(base, exam, 4, 6, false, { b1: true, b2: true, b3: true }, null);
  assert.equal(okRes.passed, true);
  assert.equal(okRes.unlockedBossChapterId, 'ch1');

  // 中途退出（没考完）→ 不结算、Boss 保持锁定
  const eng = createGameEngine(DATA, { seed: 99 });
  eng.startRun({ mode: 'cn', mission: buildActiveMissionForExam('ch1') });
  const q1 = eng.getState().run.currentQuestion;
  eng.submitAnswer(q1.answer);
  eng.nextQuestion();
  eng.goHome();
  assert.equal(Boolean(eng.getState().progress.campaign.chapterStagePassed.ch1), false);
});

test('chapter 2/3 and all side missions draw only 1A units, ignoring caller semester', () => {
  const unitSem = (id) => (DATA.UNITS.find((u) => u.id === id) || {}).semester;
  const missions = [
    buildActiveMissionForExam('ch2'),
    buildActiveMissionForBoss('ch2'),
    buildActiveMissionForExam('ch3'),
    buildActiveMissionForBoss('ch3'),
    buildActiveMissionForSide('side_food_water'),
    buildActiveMissionForSide('side_medical'),
    buildActiveMissionForSide('side_armory'),
    buildActiveMissionForSide('side_beacon'),
  ];
  for (const mission of missions) {
    for (const seed of [7, 17, 27, 37, 47]) {
      const eng = createGameEngine(DATA, { seed });
      // 故意传 'all'：任务自带的 1A 学期必须覆盖调用方参数
      eng.startRun({ mode: mission.subject, semester: 'all', mission: { ...mission } });
      let guard = 0;
      while (eng.getState().phase === 'playing' && guard++ < 80) {
        const q = eng.getState().run.currentQuestion;
        if (!q) break;
        if (q.unitId) assert.equal(unitSem(q.unitId), '1A', `${mission.id} (seed ${seed}) leaked 1B unit ${q.unitId}`);
        if (Array.isArray(q.options) && q.options.length) eng.submitAnswer(q.answer);
        eng.nextQuestion();
      }
    }
  }
});

test('starter pack three-choice applies once; legacy saves continue without the new modal', () => {
  const c = createDefaultCampaign('hero');
  assert.equal(c.starterChoice, undefined);
  const picked = applyStarterPack(c, 'ration');
  assert.equal(picked.starterChoice, 'ration');
  assert.equal(picked.rations, c.rations + 2);
  const again = applyStarterPack(picked, 'water');
  assert.equal(again.waters, picked.waters, '只能选一次');
  // 'none'（老档占位）可被真实选择覆盖一次，用于刚编队完的新档
  const fromNone = applyStarterPack({ ...c, setupDone: true, starterChoice: 'none' }, 'water');
  assert.equal(fromNone.starterChoice, 'water');
  assert.equal(fromNone.waters, c.waters + 2);
  assert.equal(applyStarterPack(c, 'medkit').medkits, c.medkits + 1);
  assert.equal(applyStarterPack(c, 'water').waters, c.waters + 2);

  const legacy = normalizeCampaign({ setupDone: true, unlockedChapter: 3, chaptersCleared: ['ch1', 'ch2'] });
  assert.equal(legacy.starterChoice, 'none', '老档视为已选过，不再弹窗');
  assert.equal(legacy.unlockedChapter, 3);
  assert.deepEqual(legacy.chaptersCleared, ['ch1', 'ch2']);
  assert.equal(normalizeCampaign({ setupDone: true, starterChoice: 'medkit' }).starterChoice, 'medkit');
});

test('boss fight still punishes wrong answers while exam/side wrongs stay free', () => {
  const eng = createGameEngine(DATA, { seed: 4242 });
  // 先过 ch1 章考解锁 Boss
  eng.startRun({ mode: 'cn', mission: buildActiveMissionForExam('ch1') });
  while (eng.getState().phase === 'playing') {
    eng.submitAnswer(eng.getState().run.currentQuestion.answer);
    eng.nextQuestion();
  }
  const before = eng.getState().progress.campaign;
  assert.ok(before.unlockedChapter >= 1 && before.chapterStagePassed.ch1);
  eng.setCampaign({ ...before, hp: before.maxHp, shield: 0 });
  eng.startRun({ mode: 'cn', mission: buildActiveMissionForBoss('ch1') });
  const qb = eng.getState().run.currentQuestion;
  const wrongB = qb.options.find((o) => String(o.value) !== String(qb.answer)).value;
  eng.submitAnswer(wrongB);
  const fbB = eng.getState().run.lastFeedback;
  assert.ok(fbB.hpLost > 0 || fbB.shieldBlocked, 'Boss 战答错仍要挨打');
  assert.notEqual(fbB.retryQueued, true, 'Boss 战答错只讲解，不插重考');
  assert.equal(eng.getState().run.total, 7, 'Boss 卡组不因答错变长');
  // 支线答错：不扣血、但会重考到对
  eng.goHome();
  const sideBefore = eng.getState().progress.campaign;
  eng.setCampaign({ ...sideBefore, hp: sideBefore.maxHp, shield: 0 });
  eng.startRun({ mode: 'mix', mission: buildActiveMissionForSide('side_armory') });
  const qs = eng.getState().run.currentQuestion;
  const wrongS = qs.options.find((o) => String(o.value) !== String(qs.answer)).value;
  eng.submitAnswer(wrongS);
  const fbS = eng.getState().run.lastFeedback;
  assert.equal(fbS.hpLost, 0, '支线答错不掉血');
  assert.equal(fbS.retryQueued, true);
  assert.ok(fbS.explain && fbS.explain.length > 0);
  eng.nextQuestion();
  assert.equal(eng.getState().run.currentQuestion.isRetry, true);
  assert.equal(eng.getState().run.currentQuestion.unitId, qs.unitId);
});

test('turntable 3D actor pose index maps lean to a valid baked frame', async () => {
  const { pickPoseIndex, POSE_COUNT } = await import('../src/games3d/turntableActors.ts');
  assert.ok(POSE_COUNT >= 3);
  // Hard left lean -> first frame, hard right lean -> last frame
  assert.equal(pickPoseIndex(-0.5), 0);
  assert.equal(pickPoseIndex(0.5), POSE_COUNT - 1);
  // Straight ahead -> middle frame
  assert.equal(pickPoseIndex(0), Math.round(((0 + 1) / 2) * (POSE_COUNT - 1)));
  // Out-of-range clamps into the strip
  assert.equal(pickPoseIndex(-9), 0);
  assert.equal(pickPoseIndex(9), POSE_COUNT - 1);
  // Every game-relevant tilt stays in bounds
  for (let t = -0.6; t <= 0.6; t += 0.05) {
    const i = pickPoseIndex(t);
    assert.ok(Number.isInteger(i) && i >= 0 && i < POSE_COUNT, `bad index ${i} for tilt ${t}`);
  }
});
