import { expect, test } from '@playwright/test';
import {
  answerOneQuestion,
  expectFeedbackAndNext,
  gotoCourseUnits,
  readSave,
  startFirstUnitPractice,
  startFresh,
  watchErrors,
} from './helpers';

const ENV_NOISE = [/favicon/i, /speechSynthesis/i, /AudioContext/i, /Autoplay is only allowed/i];

test('课程流程:进入一年级·数学·单元教学,答对一题、答错一题', async ({ page }) => {
  const { errors } = watchErrors(page, ENV_NOISE);

  await startFresh(page);
  await gotoCourseUnits(page, 'math');
  await page.locator('[data-action="set-length"][data-len="8"]').click();
  await startFirstUnitPractice(page);

  const q0 = await readSave(page);
  expect(q0?.activeRun?.deck[q0!.activeRun!.index]).toBeTruthy();

  // 第一题:答对(互动题按通过处理,同样走「答对」反馈)
  const r1 = await answerOneQuestion(page, 'correct');
  await expectFeedbackAndNext(page, true);
  expect(['correct', 'interactive-passed']).toContain(r1);

  // 之后找一道选择题答错;互动题按通过跳过后继续
  let wrongVerified = false;
  for (let attempt = 0; attempt < 5 && !wrongVerified; attempt++) {
    const r = await answerOneQuestion(page, 'wrong');
    await expectFeedbackAndNext(page, r !== 'wrong');
    if (r === 'wrong') wrongVerified = true;
  }
  expect(wrongVerified, '开头几题都是互动题,未能构造答错场景').toBe(true);

  // 答题统计已写入进度
  const save = await readSave(page);
  expect(save?.progress?.totalAnswered).toBeGreaterThanOrEqual(2);
  expect(save?.progress?.totalStars).toBeGreaterThan(0);

  expect(errors, `页面异常: ${errors.join(' | ')}`).toEqual([]);
});
