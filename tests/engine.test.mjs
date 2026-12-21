import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DATA = require('../game/data.js');
const CARDS_MOD = require('../game/cards.js');
const PRACTICE_MOD = require('../game/practice.js');
const { createGameEngine } = require('../game/engine.js');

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

test('v4 lesson blueprints cover all 39 Grade 1 units accurately (① 学原理 → ② 学方法)', () => {
  const engine = createGameEngine(DATA, { seed: 123 });
  assert.equal(DATA.UNITS.length, 39);
  for (const u of DATA.UNITS) {
    const lesson = engine.getLessonFor(u.id);
    assert.ok(lesson, `missing lesson for ${u.id}`);
    assert.ok(lesson.principle && lesson.principle.title.length > 2 && lesson.principle.summary.length > 8);
    assert.ok(lesson.method && lesson.method.rule.length > 2 && Array.isArray(lesson.method.steps) && lesson.method.steps.length === 3);
  }
});

test('all 39 textbook units are playable end-to-end across 8 / 12 / 16 question lengths with valid invariants', () => {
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
  assert.equal(DATA.UNITS.length, 39);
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
  assert.equal(seen, 39);
  // Ensure unverified 1B English U1-U2 were NOT fabricated
  const en1B = engine.getUnitsFor(1, '1B', 'en');
  assert.equal(en1B.length, 4);
  assert.deepEqual(en1B.map((u) => u.id), ['en_1b_u3', 'en_1b_u4', 'en_1b_u5', 'en_1b_u6']);
});

test('v4 card bank integrity: 3 series x 8 cards = 24 (3 R, 3 SR, 1 SSR, 1 UR each)', () => {
  assert.equal(DATA.CARD_SERIES.length, 3);
  assert.equal(DATA.CARDS.length, 24);
  assert.equal(new Set(DATA.CARDS.map((c) => c.id)).size, 24);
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

test('v3 save migration to v4 preserves stars, coins, cards, unitStats, and adds practiceLength=12', () => {
  const v3Save = {
    version: 3,
    seed: 555,
    progress: {
      totalStars: 82,
      totalAnswered: 54,
      totalCorrect: 50,
      bestStreak: 11,
      coins: 190,
      cards: { egg_r1: 2, hero_ssr1: 1 },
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
      audioSettings: { zhVoiceURI: '', enVoiceURI: '', speed: 'brisk', sfxOn: true, speechOn: true, bgmOn: false, praiseVoiceOn: true },
    },
  };
  const engine = createGameEngine(DATA, { progress: v3Save.progress, seed: v3Save.seed });
  const p = engine.getState().progress;
  assert.equal(p.totalStars, 82);
  assert.equal(p.coins, 190);
  assert.deepEqual(p.cards, { egg_r1: 2, hero_ssr1: 1 });
  assert.equal(p.semester, '1B');
  assert.equal(p.subject, 'math');
  assert.equal(p.practiceLength, 12);
  assert.equal(p.audioSettings.speed, 'brisk');
  assert.equal(engine.serialize().version, 4);
});
