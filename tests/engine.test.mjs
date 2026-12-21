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
