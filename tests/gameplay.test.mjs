import test from 'node:test';
import assert from 'node:assert/strict';

import { DATA } from '../src/curriculum/data.ts';
import { createGameEngine } from '../src/curriculum/engine.ts';
import { buildActiveMissionForExam } from '../src/campaign/campaign.ts';

// 玩法回归测试：答错讲解到位、错题重练会换同类新题、分级讲解只增不减。

test('english balloon wrong answer explains the word↔meaning, not just "listen again"', () => {
  let checked = 0;
  for (let seed = 1; seed <= 40 && checked < 3; seed++) {
    const eng = createGameEngine(DATA, { seed });
    eng.startRun({ unitId: 'en_1a_u4', length: 16 });
    while (eng.getState().phase === 'playing') {
      const q = eng.getState().run.currentQuestion;
      if (q && String(q.kind).startsWith('en_balloon')) {
        const wrong = q.options.find((o) => String(o.value) !== String(q.answer)).value;
        const fb = eng.submitAnswer(wrong).feedback;
        assert.equal(fb.correct, false);
        // 讲解必须报出正确答案，且给出「英文 ↔ 中文」映射（含引号里的英文单词）
        assert.ok(fb.explain && fb.explain.includes(String(q.answer)), `balloon explain 未包含答案: "${fb.explain}"`);
        assert.match(fb.explain, /"[A-Za-z]/, `balloon explain 未给出英文拼写: "${fb.explain}"`);
        checked += 1;
        break;
      }
      eng.submitAnswer(q.answer);
      eng.nextQuestion();
    }
  }
  assert.ok(checked >= 3, `未能覆盖到足够的英语气球题（checked=${checked}）`);
});

test('regular-practice wrong answer re-queues a same-type variant, not the identical question', () => {
  let verified = 0;
  for (let seed = 51; seed <= 90 && verified < 4; seed++) {
    const eng = createGameEngine(DATA, { seed });
    eng.startRun({ unitId: 'cn_1b_u1', length: 8 });
    const firstQ = eng.getState().run.currentQuestion;
    const wrong = firstQ.options.find((o) => String(o.value) !== String(firstQ.answer)).value;
    const fb = eng.submitAnswer(wrong).feedback;
    assert.equal(fb.retryQueued, true, '普通练习答错必须排入重考');
    assert.equal(eng.getState().run.total, 8 + 1, '重考只新增一道题');
    // 前进到被排入的重考题（默认延迟 2 题，中途全部答对）
    let retry = null;
    for (let step = 0; step < 4 && eng.getState().phase === 'playing'; step++) {
      const q = eng.getState().run.currentQuestion;
      if (q.isRetry) {
        retry = q;
        break;
      }
      eng.submitAnswer(q.answer);
      eng.nextQuestion();
    }
    assert.ok(retry, '重考题应出现在队列中');
    assert.equal(retry.unitId, firstQ.unitId, '重考必须同单元');
    assert.notEqual(retry.prompt, firstQ.prompt, '重考应是同类新题，而不是原题复制');
    assert.ok(retry.options.length >= 2, '重考题必须可点选');
    verified += 1;
  }
  assert.ok(verified >= 4, `未覆盖到足够的同类重考样例（verified=${verified}）`);
});

test('tiered explanation only grows: 2nd miss keeps the 1st-miss rule text and adds a recap', () => {
  const eng = createGameEngine(DATA, { seed: 2026 });
  eng.startRun({ mode: 'cn', semester: '1A', mission: buildActiveMissionForExam('ch1') });
  const firstQ = eng.getState().run.currentQuestion;

  const w1 = firstQ.options.find((o) => String(o.value) !== String(firstQ.answer)).value;
  const explain1 = eng.submitAnswer(w1).feedback.explain;
  assert.ok(explain1 && explain1.length > 0, '首错必须带讲解');
  eng.nextQuestion();

  const retry = eng.getState().run.currentQuestion;
  assert.equal(retry.isRetry, true);
  assert.equal(retry.slotId, firstQ.slotId);
  const retryBase = retry.explain || retry.hint || '';
  assert.ok(retryBase.length > 0, '同类新题也应自带讲解规律');
  const w2 = retry.options.find((o) => String(o.value) !== String(retry.answer)).value;
  const fb2 = eng.submitAnswer(w2).feedback;
  // 第二错：保留同类新题的规律原文，再追加「再记一遍 + 答案」加强，讲解只增不减
  assert.ok(fb2.explain.startsWith(retryBase), '二错讲解应保留首错讲到的规律');
  assert.ok(fb2.explain.includes('再记一遍'), '二错讲解应追加复述');
  assert.ok(fb2.explain.includes(String(retry.answer)), '二错讲解应点明正确答案');
  assert.ok(fb2.explain.length > retryBase.length, '二错讲解不得比首错更简略');
});

test('every curated CN explain agrees with its own answer (no fabricated mismatches)', () => {
  const withExplain = DATA.CN_BANK.filter((x) => x.explain);
  assert.ok(withExplain.length >= 7, `应至少为常见易错题型补 7 条讲解（实际 ${withExplain.length}）`);
  for (const item of withExplain) {
    assert.ok(item.explain.includes(item.ans), `讲解与答案不符: ${item.prompt} → ${item.ans}`);
    assert.ok(item.explain.length > item.hint.length, `讲解应在口诀 hint 之外补充辨析: ${item.prompt}`);
  }
});
