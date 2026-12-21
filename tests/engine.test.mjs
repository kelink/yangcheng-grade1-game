import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DATA = require('../game/data.js');
const { createGameEngine } = require('../game/engine.js');

test('data bank integrity: every CN unit has >= 6 items and unique valid options', () => {
  const cnUnits = DATA.UNITS.filter((u) => u.subject === 'cn');
  for (const u of cnUnits) {
    const items = DATA.CN_BANK.filter((x) => x.unit === u.id);
    assert.ok(items.length >= 6, `unit ${u.id} has only ${items.length} CN items`);
    for (const item of items) {
      assert.ok(item.opts.includes(item.ans), `answer missing in ${u.id}: ${item.prompt}`);
      assert.equal(new Set(item.opts).size, item.opts.length, `dup opts in ${u.id}: ${item.prompt}`);
      assert.ok(item.hint.length > 0);
    }
  }
  assert.equal(DATA.BALANCE.badges.length, 12);
});

test('all 39 textbook units are playable end-to-end with valid unique options and star mastery', () => {
  for (let i = 0; i < DATA.UNITS.length; i++) {
    const u = DATA.UNITS[i];
    const engine = createGameEngine(DATA, { seed: 100 + i });
    engine.startRun({ unitId: u.id, difficulty: 'easy' });
    assert.equal(engine.getState().run.unitId, u.id);
    let safety = 0;
    while (engine.getState().phase === 'playing' && safety++ < 25) {
      const q = engine.getState().run.currentQuestion;
      assert.equal(q.unitId, u.id);
      assert.ok(q.options.length >= 3, `too few opts in ${u.id}`);
      const vals = q.options.map((o) => String(o.value));
      assert.equal(new Set(vals).size, vals.length, `dup opts in ${u.id}: ${JSON.stringify(q)}`);
      assert.ok(vals.includes(String(q.answer)), `answer missing in ${u.id}: ${JSON.stringify(q)}`);
      // No visual color answer leakage on English color questions
      if (q.kind === 'en_balloon_en') assert.ok(q.options.every((o) => !o.swatch), 'swatch leaked on en_balloon_en');
      if (q.kind === 'en_balloon_zh') assert.equal(q.colorSwatch, null, 'colorSwatch leaked on en_balloon_zh');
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
    assert.equal(end.phase, 'settled', `unit ${u.id} did not settle`);
    assert.equal(end.progress.unitStats[u.id].stars, 3, `perfect run should earn 3 stars for ${u.id}`);
  }
});

test('semesters 1A, 1B and all mix runs work deterministically and exclude extra clock from mix', () => {
  for (const sem of ['1A', '1B', 'all']) {
    const e1 = createGameEngine(DATA, { seed: 2026 });
    const e2 = createGameEngine(DATA, { seed: 2026 });
    const s1 = e1.startRun({ mode: 'mix', semester: sem, difficulty: 'normal' });
    const s2 = e2.startRun({ mode: 'mix', semester: sem, difficulty: 'normal' });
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
  engine.startRun({ unitId: 'cn_1b_u1', difficulty: 'easy' });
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

test('serialize/restore preserves unitStats, semester and active unit run', () => {
  const e1 = createGameEngine(DATA, { seed: 303 });
  e1.startRun({ unitId: 'en_1b_u3', difficulty: 'normal' });
  const q0 = e1.getState().run.currentQuestion;
  e1.submitAnswer(q0.answer);
  e1.nextQuestion();
  e1.pause();

  const snap = e1.serialize();
  const e2 = createGameEngine(DATA, { seed: 1 });
  assert.equal(e2.restore(snap), true);
  assert.equal(e2.getState().phase, 'paused');
  assert.equal(e2.getState().run.unitId, 'en_1b_u3');
  assert.equal(e2.getState().progress.semester, '1B');
  e2.resume();
  assert.equal(e2.getState().phase, 'playing');
});

test('history keeps only most recent 5 runs', () => {
  const engine = createGameEngine(DATA, { seed: 999 });
  for (let i = 0; i < 7; i++) {
    engine.startRun({ unitId: 'math_1b_u6', difficulty: 'easy' });
    while (engine.getState().phase === 'playing') {
      engine.submitAnswer(engine.getState().run.currentQuestion.answer);
      engine.nextQuestion();
    }
  }
  assert.equal(engine.getState().progress.history.length, 5);
  assert.ok(engine.getState().progress.badges.includes('math_15'));
});

test('v3 curriculum tree: strict separation, zero cross-subject leakage, Grades 2-6 empty', () => {
  assert.equal(DATA.UNITS.length, 39);
  assert.equal(DATA.GRADES.length, 6);
  assert.equal(DATA.GRADES[0].unlocked, true);
  for (let g = 2; g <= 6; g++) {
    assert.equal(DATA.GRADES[g - 1].unlocked, false);
  }
  const engine = createGameEngine(DATA, { seed: 101 });
  assert.equal(engine.getUnitsFor(2, '1A', 'cn').length, 0);

  let seen = 0;
  for (const sem of ['1A', '1B']) {
    for (const subj of ['cn', 'math', 'en']) {
      const list = engine.getUnitsFor(1, sem, subj);
      assert.ok(list.length > 0, `empty list for ${sem}/${subj}`);
      for (const u of list) {
        assert.equal(u.semester, sem, `semester leak on ${u.id}`);
        assert.equal(u.subject, subj, `subject leak on ${u.id}`);
      }
      seen += list.length;
    }
  }
  assert.equal(seen, 39, 'every Grade 1 unit appears in exactly one semester+subject bucket');

  const math1A = engine.getUnitsFor(1, '1A', 'math');
  const clock = math1A.find((u) => u.id === 'math_extra_clock');
  assert.ok(clock && clock.isExtra === true, 'math_extra_clock must be badged isExtra inside Grade 1A math');
});

test('v3 card bank integrity: 3 series x 8 cards = 24 (3 R, 3 SR, 1 SSR, 1 UR each)', () => {
  const CARDS_MOD = require('../game/cards.js');
  assert.equal(DATA.CARD_SERIES.length, 3);
  assert.equal(DATA.CARDS.length, 24);
  assert.equal(new Set(DATA.CARDS.map((c) => c.id)).size, 24);

  for (const ser of DATA.CARD_SERIES) {
    const sc = DATA.CARDS.filter((c) => c.series === ser.id);
    assert.equal(sc.length, 8, `series ${ser.id} count`);
    assert.equal(sc.filter((c) => c.rarity === 'R').length, 3);
    assert.equal(sc.filter((c) => c.rarity === 'SR').length, 3);
    assert.equal(sc.filter((c) => c.rarity === 'SSR').length, 1);
    assert.equal(sc.filter((c) => c.rarity === 'UR').length, 1);
    for (const card of sc) {
      const svg = CARDS_MOD.renderCardArt(card.id);
      assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `invalid SVG for ${card.id}`);
    }
  }
});

test('v3 economy: starting coins, coin awards, single/5-pack draw, SR+ guarantee, duplicate refund', () => {
  const engine = createGameEngine(DATA, { seed: 42 });
  assert.equal(engine.getState().progress.coins, 25);

  // Insufficient funds check
  const failDraw = engine.drawPack('egg', 1);
  assert.equal(failDraw.ok, false);
  assert.equal(failDraw.reason, 'insufficient_coins');
  assert.equal(failDraw.needed, 25);

  // First perfect unit run: 3★ (60) + combo(6 streak -> 20) + first clear (40) = +120
  engine.startRun({ unitId: 'cn_1a_u1', difficulty: 'easy' });
  while (engine.getState().phase === 'playing') {
    engine.submitAnswer(engine.getState().run.currentQuestion.answer);
    engine.nextQuestion();
  }
  const s1 = engine.getState().run.summary;
  assert.equal(s1.isFirstClear, true);
  assert.equal(s1.coinBreakdown.base, 60);
  assert.equal(s1.coinBreakdown.combo, 20);
  assert.equal(s1.coinBreakdown.firstClear, 40);
  assert.equal(s1.coinsEarned, 120);
  assert.equal(engine.getState().progress.coins, 145);

  // Second run on same unit must NOT re-award first-clear bonus
  engine.startRun({ unitId: 'cn_1a_u1', difficulty: 'easy' });
  while (engine.getState().phase === 'playing') {
    engine.submitAnswer(engine.getState().run.currentQuestion.answer);
    engine.nextQuestion();
  }
  const s2 = engine.getState().run.summary;
  assert.equal(s2.isFirstClear, false);
  assert.equal(s2.coinBreakdown.firstClear, 0);
  assert.equal(engine.getState().progress.coins, 225);

  // Draw single pack (50 coins)
  const d1 = engine.drawPack('egg', 1);
  assert.equal(d1.ok, true);
  assert.equal(d1.results.length, 1);
  assert.equal(engine.getState().progress.coins, 175 + d1.totalRefund);

  // Stress-test 5-pack SR+ guarantee & duplicate refunds across 30 packs
  const refundMap = DATA.BALANCE.economy.dupRefund;
  for (let i = 0; i < 30; i++) {
    const e = createGameEngine(DATA, {
      seed: 1000 + i * 17,
      progress: { coins: 500, cards: { egg_r1: 1, egg_sr1: 1, egg_ssr1: 1, egg_ur1: 1 } },
    });
    const before = e.getState().progress.coins;
    const res = e.drawPack('egg', 5);
    assert.equal(res.ok, true);
    assert.equal(res.results.length, 5);
    assert.ok(
      res.results.some((r) => r.rarity === 'SR' || r.rarity === 'SSR' || r.rarity === 'UR'),
      `5-pack seed ${1000 + i * 17} violated SR+ guarantee`
    );
    let expectedRefund = 0;
    for (const r of res.results) {
      if (!r.isNew) {
        assert.equal(r.refund, refundMap[r.rarity]);
        expectedRefund += r.refund;
      } else {
        assert.equal(r.refund, 0);
      }
    }
    assert.equal(res.totalRefund, expectedRefund);
    assert.equal(e.getState().progress.coins, before - 200 + expectedRefund);
  }
});

test('v2 save migration preserves all stars/unitStats/badges and adds v3 defaults', () => {
  const v2Save = {
    version: 2,
    seed: 555,
    progress: {
      totalStars: 48,
      totalAnswered: 32,
      totalCorrect: 30,
      bestStreak: 9,
      bySubject: {
        cn: { answered: 12, correct: 11 },
        math: { answered: 10, correct: 10 },
        en: { answered: 10, correct: 9 },
      },
      unitStats: {
        cn_1a_u1: { runs: 2, bestAccuracy: 100, stars: 3 },
        math_1b_u6: { runs: 1, bestAccuracy: 83, stars: 2 },
      },
      badges: ['first_star', 'first_run', 'streak_3'],
      history: [{ id: 'h1', mode: 'cn', correct: 6, total: 6, accuracy: 100, starsEarned: 8 }],
      weakSpots: [{ topic: '语文·拼音', count: 1 }],
      today: { date: '2026-12-21', answered: 6, correct: 6 },
      semester: '1B',
      difficulty: 'challenge',
      soundOn: false,
      speechOn: true,
    },
  };

  const engine = createGameEngine(DATA, { progress: v2Save.progress, seed: v2Save.seed });
  const p = engine.getState().progress;
  assert.equal(p.totalStars, 48);
  assert.equal(p.bestStreak, 9);
  assert.equal(p.unitStats.cn_1a_u1.stars, 3);
  assert.equal(p.unitStats.math_1b_u6.stars, 2);
  assert.deepEqual(p.badges, ['first_star', 'first_run', 'streak_3']);
  assert.equal(p.semester, '1B');
  assert.equal(p.difficulty, 'challenge');
  // v3 defaults initialized cleanly
  assert.equal(p.grade, 1);
  assert.equal(p.subject, 'cn');
  assert.equal(p.coins, 25);
  assert.deepEqual(p.cards, {});
  assert.equal(p.firstClearedUnits.cn_1a_u1, true);
  assert.equal(p.firstClearedUnits.math_1b_u6, true);
  assert.equal(p.audioSettings.sfxOn, false);
  assert.equal(p.audioSettings.speechOn, true);
  assert.equal(p.audioSettings.bgmOn, false);

  // Audio settings update stays synced
  engine.updateAudioSettings({ sfxOn: true, speed: 'brisk', bgmOn: true });
  assert.equal(engine.getState().progress.soundOn, true);
  assert.equal(engine.getState().progress.audioSettings.speed, 'brisk');
  assert.equal(engine.getState().progress.audioSettings.bgmOn, true);
  assert.equal(engine.serialize().version, 3);
});
