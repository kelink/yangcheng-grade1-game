import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const DATA = require('../game/data.js');
const { createGameEngine } = require('../game/engine.js');

test('data bank integrity: unique options, answer present, non-empty hints', () => {
  for (const item of DATA.CN_PINYIN) {
    assert.ok(item.options.includes(item.pinyin), `pinyin missing for ${item.char}`);
    assert.equal(new Set(item.options).size, item.options.length, `dup options for ${item.char}`);
    assert.ok(item.hint.length > 0);
  }
  for (const item of DATA.CN_ANTONYMS) {
    assert.ok(item.options.includes(item.answer), `antonym missing for ${item.word}`);
    assert.equal(new Set(item.options).size, item.options.length, `dup options for ${item.word}`);
  }
  for (const item of DATA.CN_CLASSIFIERS) {
    assert.ok(item.options.includes(item.answer), `classifier missing for ${item.noun}`);
    assert.equal(new Set(item.options).size, item.options.length, `dup options for ${item.noun}`);
  }
  for (const item of DATA.CN_POEMS) {
    assert.ok(item.options.includes(item.answer), `poem answer missing for ${item.title}`);
    assert.equal(new Set(item.options).size, item.options.length, `dup options for ${item.title}`);
  }
  for (const item of DATA.EN_PHRASES) {
    assert.ok(item.options.includes(item.answer), `phrase answer missing for ${item.en}`);
  }
  assert.ok(DATA.EN_WORDS.length >= 40, 'should have rich Grade 1 English vocab');
  assert.equal(DATA.BALANCE.badges.length, 12, 'should have 12 badges');
});

test('determinism: identical seed produces identical deck', () => {
  const e1 = createGameEngine(DATA, { seed: 42 });
  const e2 = createGameEngine(DATA, { seed: 42 });
  const s1 = e1.startRun('mix', 'normal');
  const s2 = e2.startRun('mix', 'normal');
  assert.deepEqual(s1.run.currentQuestion, s2.run.currentQuestion);
  assert.equal(s1.run.total, 12);
});

test('full mix run: perfect score settles, awards stars, dimsum, badges, history', () => {
  const engine = createGameEngine(DATA, { seed: 1001, now: () => 1766320000000 });
  engine.startRun('mix', 'normal');

  let safety = 0;
  while (engine.getState().phase === 'playing' && safety++ < 40) {
    const q = engine.getState().run.currentQuestion;
    assert.ok(q && q.options.some((o) => String(o.value) === String(q.answer)));
    const res = engine.submitAnswer(q.answer);
    assert.equal(res.ok, true);
    assert.equal(res.feedback.correct, true);
    // cannot double-submit before next
    assert.equal(engine.submitAnswer(q.answer).ok, false);
    engine.nextQuestion();
  }

  const finalState = engine.getState();
  assert.equal(finalState.phase, 'settled');
  assert.equal(finalState.run.summary.accuracy, 100);
  assert.equal(finalState.run.summary.correct, 12);
  assert.equal(finalState.run.dimsum.length, 12);
  assert.ok(finalState.progress.badges.includes('first_star'));
  assert.ok(finalState.progress.badges.includes('first_run'));
  assert.ok(finalState.progress.badges.includes('streak_8'));
  assert.ok(finalState.progress.badges.includes('all_round'));
  assert.equal(finalState.progress.history.length, 1);
  assert.equal(finalState.progress.bySubject.cn.correct, 4);
  assert.equal(finalState.progress.bySubject.math.correct, 4);
  assert.equal(finalState.progress.bySubject.en.correct, 4);
});

test('gentle retry queue: wrong answer re-queues once without deducting stars', () => {
  const engine = createGameEngine(DATA, { seed: 77 });
  engine.startRun('cn', 'easy');
  const firstQ = engine.getState().run.currentQuestion;
  const wrong = firstQ.options.find((o) => o.value !== firstQ.answer).value;

  const beforeLen = engine.getState().run.total;
  const res = engine.submitAnswer(wrong);
  assert.equal(res.feedback.correct, false);
  assert.equal(res.feedback.starsGained, 0);
  assert.equal(engine.getState().run.total, beforeLen + 1, 'should insert one gentle retry question');
  assert.equal(engine.getState().progress.totalStars, 0);
  assert.ok(engine.getState().progress.weakSpots.length >= 1);

  engine.nextQuestion();
  let seenRetry = false;
  let guard = 0;
  while (engine.getState().phase === 'playing' && guard++ < 30) {
    const q = engine.getState().run.currentQuestion;
    if (q.isRetry) seenRetry = true;
    engine.submitAnswer(q.answer);
    engine.nextQuestion();
  }
  assert.equal(seenRetry, true, 'retry question must appear later in the deck');
  assert.equal(engine.getState().phase, 'settled');
});

test('pause, resume, serialize and restore preserve active run', () => {
  const e1 = createGameEngine(DATA, { seed: 555 });
  e1.startRun('math', 'challenge');
  const q0 = e1.getState().run.currentQuestion;
  e1.submitAnswer(q0.answer);
  e1.nextQuestion();
  e1.pause();
  assert.equal(e1.getState().phase, 'paused');

  const snap = e1.serialize();
  const e2 = createGameEngine(DATA, { seed: 1 });
  assert.equal(e2.restore(snap), true);
  assert.equal(e2.getState().phase, 'paused');
  assert.equal(e2.getState().run.index, 1);
  assert.equal(e2.getState().progress.totalCorrect, 1);

  e2.resume();
  assert.equal(e2.getState().phase, 'playing');
  const q1 = e2.getState().run.currentQuestion;
  assert.ok(q1);
});

test('math generators cover valid ranges across difficulties', () => {
  for (const diff of ['easy', 'normal', 'challenge']) {
    const engine = createGameEngine(DATA, { seed: diff.length * 1234 });
    engine.startRun('math', diff);
    let safety = 0;
    while (engine.getState().phase === 'playing' && safety++ < 30) {
      const q = engine.getState().run.currentQuestion;
      assert.ok(q.options.length >= 3, `expected >=3 options for ${q.kind}`);
      assert.equal(new Set(q.options.map((o) => o.value)).size, q.options.length, `dup math options for ${q.kind}`);
      assert.ok(q.options.some((o) => o.value === q.answer), `answer missing for ${q.kind}`);
      if (q.kind === 'add10') {
        assert.ok(Number(q.answer) <= 10);
      }
      if (q.kind === 'make10') {
        assert.ok(q.visual.a + q.visual.need === 10);
        assert.ok(10 + q.visual.rest === Number(q.answer));
      }
      engine.submitAnswer(q.answer);
      engine.nextQuestion();
    }
    assert.equal(engine.getState().phase, 'settled');
  }
});

test('history keeps only the most recent 5 runs', () => {
  const engine = createGameEngine(DATA, { seed: 999 });
  for (let run = 0; run < 7; run++) {
    engine.startRun('en', 'easy');
    while (engine.getState().phase === 'playing') {
      const q = engine.getState().run.currentQuestion;
      engine.submitAnswer(q.answer);
      engine.nextQuestion();
    }
  }
  assert.equal(engine.getState().progress.history.length, 5);
  assert.ok(engine.getState().progress.badges.includes('en_15'));
});
