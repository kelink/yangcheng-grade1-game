import test from 'node:test';
import assert from 'node:assert/strict';

import { CORRECT_HOLD_MS, teachHoldMs, teachLabel } from '../src/games/teach.ts';

const card = (answer, correctIndex = 0) => ({ answer, correctIndex });

test('the wrong-answer teaching beat is clearly longer than the reward beat', () => {
  assert.ok(teachHoldMs(card('白色')) >= CORRECT_HOLD_MS * 2);
});

test('longer answers get more reading time, clamped so a run never stalls', () => {
  assert.equal(teachHoldMs(card('白色')), 1400);
  assert.ok(teachHoldMs(card('蝴蝶结')) > teachHoldMs(card('白色')));
  assert.equal(teachHoldMs(card('一'.repeat(40))), 2400);
});

test('answer length counts characters, not UTF-16 code units', () => {
  assert.equal(teachHoldMs(card('😀😀😀😀')), teachHoldMs(card('一二三四')));
});

test('the teaching label ties the answer back to its card number', () => {
  assert.equal(teachLabel(card('白色', 0)), '01 · 白色');
  assert.equal(teachLabel(card('唱歌', 2)), '03 · 唱歌');
});
